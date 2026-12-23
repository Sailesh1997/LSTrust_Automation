import { test } from '../../../main/fixtures';
import { expect } from '@playwright/test';
import { createBdd, DataTable } from 'playwright-bdd';
import {
  PlansToQuotePage, ProposalCensusPage, ProposalDetailsPage, ProposalDocumentPage, ProposalListPage, ProspectDetailsPage, RatesAndPricingPage, ReviewAndSendPage,
} from '../../pages/lstrust/proposal-pages';
import { evidence, onlyOncePerRun, pageObject, requireFromRun, scenario } from './common.steps';
import { readRunState, saveRunState } from '../../support/lstrust/test-data';
import { waitForMessage } from '../../support/lstrust/mailbox';

const { Given, When, Then } = createBdd(test);

const list = () => pageObject<ProposalListPage>('Proposal List Page');
const prospectDetails = () => pageObject<ProspectDetailsPage>('Prospect Details Page');
const census = () => pageObject<ProposalCensusPage>('Proposal Census Page');
const plans = () => pageObject<PlansToQuotePage>('Plans To Quote Page');
const rates = () => pageObject<RatesAndPricingPage>('Rates And Pricing Page');
const documentStep = () => pageObject<ProposalDocumentPage>('Proposal Document Page');
const reviewAndSend = () => pageObject<ReviewAndSendPage>('Review And Send Page');
const details = () => pageObject<ProposalDetailsPage>('Proposal Details Page');

/** The steps of Create Proposal, by the name shown in the step bar. */
const STEPS: Record<string, () => { path(): string; open(id: string): Promise<void> }> = {
  'Prospect Details': prospectDetails,
  'Employee Census': census,
  'Plans to Quote': plans,
  'Rates & Pricing': rates,
  'Proposal Document': documentStep,
  'Review & Send': reviewAndSend,
};

// ---------- Dates as the proposal pages show them ----------

/** A MM/DD/YYYY date from the test data as a Date. */
const parseDate = (mmddyyyy: string) => {
  const [m, d, y] = mmddyyyy.split('/').map(Number);
  return new Date(y, m - 1, d);
};
const mdy = (d: Date) => d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
/** "February 1, 2027", as in the email subject. */
const longDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
/** "Feb 2027", as in the file names. */
const monthYear = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

const effectiveDate = () => parseDate(scenario.data.prospect.effectiveDate);
/** Valid Until fills in as 30 days after the requested effective date. */
const validUntil = () => {
  const d = effectiveDate();
  d.setDate(d.getDate() + 30);
  return d;
};
const proposalSubject = () => `Your L&S Trust benefits proposal for ${longDate(effectiveDate())}`;
const proposalFileName = () => `${scenario.data.prospect.groupName} – L&S Trust Proposal – ${monthYear(effectiveDate())}`;
const agentName = () => `${scenario.data.agent.firstName} ${scenario.data.agent.lastName}`;
/** The email of the agent Producer Onboarding created in this run. */
const agentEmail = () => readRunState().agentEmail;
const proposalId = (testInfo: any) => requireFromRun(testInfo, 'proposalId', 'Saving the prospect details');

// ---------- List ----------

When('the agent opens Proposals', async () => {
  await list().open();
});

Then('the proposal list says {string} with the filters {string} and {string}', async ({ page, $testInfo }, empty: string, status: string, agent: string) => {
  const l = list();
  await expect(page.getByText(empty, { exact: true })).toBeVisible();
  await expect(page.getByText(status, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText(agent, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await evidence(page, $testInfo, 'empty proposal list');
  await expect(l.createProposalButton).toBeEnabled();
});

Then('the proposal is listed with status {string}, its effective date, members, lowest monthly total and valid-until date', async ({ page, $testInfo }, status: string) => {
  requireFromRun($testInfo, 'lowestMonthlyTotal', 'Getting the rates');
  const l = list();
  await l.open();
  const row = l.row(scenario.data.prospect.proposalName);
  await expect(row, 'Proposal row').toHaveCount(1);
  await expect(row).toContainText(status);
  await expect(row).toContainText(mdy(effectiveDate()));
  await expect(row).toContainText(String(scenario.data.employees.length));
  await expect(row).toContainText(readRunState().lowestMonthlyTotal);
  await expect(row).toContainText(mdy(validUntil()));
  await evidence(page, $testInfo, `proposal listed ${status}`);
});

Then('the proposal actions offer:', async ({ page, $testInfo }, table: DataTable) => {
  await list().openRowMenu(scenario.data.prospect.proposalName);
  for (const row of table.hashes()) {
    await expect(page.getByRole('menuitem', { name: row.action, exact: true }), `Action "${row.action}"`).toBeVisible();
  }
  await evidence(page, $testInfo, 'proposal actions');
  await page.keyboard.press('Escape');
});

// ---------- Moving through the steps ----------

When('the agent opens Create Proposal', async () => {
  await prospectDetails().openNew();
});

When('the agent opens proposal step {string}', async ({ $testInfo }, step: string) => {
  await STEPS[step]().open(proposalId($testInfo));
});

When('the agent clicks Next on the proposal', async () => {
  await prospectDetails().nextButton.click();
});

Then('the proposal opens on step {string}', async ({ page, $testInfo }, step: string) => {
  const path = STEPS[step]().path();
  await expect(page, `Next opens ${step}`).toHaveURL(new RegExp(`/proposals/${path}/[0-9a-f-]{36}`), { timeout: 60000 });
  await expect(prospectDetails().prospect(scenario.data.prospect.groupName)).toBeVisible();
  await evidence(page, $testInfo, `proposal step ${step}`);
});

Then('the proposal stays on step {string}', async ({ page }, step: string) => {
  await expect(page).toHaveURL(new RegExp(`/proposals/${STEPS[step]().path()}`));
});

// ---------- Step 1: Prospect Details ----------

Then('{string} is shown for these prospect fields:', async ({ page, $testInfo }, message: string, table: DataTable) => {
  const p = prospectDetails();
  for (const row of table.hashes()) {
    await expect(p.fieldError(ProspectDetailsPage.REQUIRED_FIELDS[row.field]), `"${row.field}" shows "${message}"`).toHaveText(message);
  }
  await evidence(page, $testInfo, 'prospect details required');
});

When('the agent chooses the address suggestion from the test data', async () => {
  const pr = scenario.data.prospect;
  await prospectDetails().chooseAddress(pr.addressSearch, pr.addressSuggestion);
});

Then('the city, state and ZIP code are filled in from the address', async ({ page, $testInfo }) => {
  const p = prospectDetails();
  const pr = scenario.data.prospect;
  await expect(p.cityInput).toHaveValue(pr.city);
  await expect(p.stateValue).toHaveValue(pr.stateCode);
  await expect(p.zipCodeInput).toHaveValue(pr.zipCode);
  await evidence(page, $testInfo, 'address filled in');
});

When('the agent enters the requested effective date from the test data', async () => {
  const p = prospectDetails();
  await p.enterDate(p.effectiveDateInput, scenario.data.prospect.effectiveDate);
});

Then('Valid Until is filled in as 30 days after the requested effective date', async () => {
  await expect(prospectDetails().validUntilInput).toHaveValue(mdy(validUntil()));
});

When('the agent enters the prospect details from the test data', async () => {
  const p = prospectDetails();
  const pr = scenario.data.prospect;
  await p.enterDate(p.effectiveDateInput, pr.effectiveDate);
  await p.groupNameInput.fill(pr.groupName);
  await p.chooseAddress(pr.addressSearch, pr.addressSuggestion);
  await expect(p.zipCodeInput).toHaveValue(pr.zipCode);
  await p.industryInput.fill(pr.industry);
  await p.eligibleEmployeeCountInput.fill(pr.eligibleEmployeeCount);
  await p.contactFirstNameInput.fill(pr.contact.firstName);
  await p.contactLastNameInput.fill(pr.contact.lastName);
  await p.contactTitleInput.fill(pr.contact.title);
  await p.contactEmailInput.fill(pr.contact.email);
  await p.contactPhoneInput.fill(pr.contact.phone);
  await p.proposalNameInput.fill(pr.proposalName);
  await expect(p.validUntilInput).toHaveValue(mdy(validUntil()));
});

When('the agent saves the prospect details with Next', async ({ page, $testInfo }) => {
  onlyOncePerRun($testInfo, 'proposalId', 'Saving the prospect details');
  await prospectDetails().nextButton.click();
  await expect(page, 'Next saves the prospect and opens Employee Census').toHaveURL(/\/proposals\/employee-census\/[0-9a-f-]{36}/, { timeout: 60000 });
  await expect(prospectDetails().savedMessage).toBeVisible();
  saveRunState({ proposalId: page.url().split('/').pop() });
});

// ---------- Step 2: Employee Census ----------

Then('Employee Census offers a census file upload or manual entry', async ({ page, $testInfo }) => {
  const c = census();
  await expect(page.getByRole('radio', { name: /^Upload a census file/ })).toBeVisible();
  await expect(c.manualEntryOption).toBeVisible();
  await evidence(page, $testInfo, 'census choice');
});

Then('the proposal Next button is disabled', async () => {
  await expect(census().nextButton).toBeDisabled();
});

When('the agent adds the employees from the test data manually', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'proposalId', 'Saving the prospect details');
  onlyOncePerRun($testInfo, 'proposalEmployeesAddedAt', 'Adding the proposal employees');
  saveRunState({ proposalEmployeesAddedAt: new Date().toISOString() });
  const c = census();
  await c.manualEntryOption.click();
  for (const e of scenario.data.employees) await c.addEmployee(e);
});

Then('the census lists every employee with date of birth, sex, ZIP code, state, spouse and children', async ({ page, $testInfo }) => {
  const c = census();
  for (const e of scenario.data.employees) {
    const row = c.row(`${e.lastName}, ${e.firstName}`);
    await expect(row, `${e.firstName} ${e.lastName} listed`).toHaveCount(1);
    for (const value of [e.dateOfBirth, e.sex, e.zipCode, e.stateCode, e.spouse ? 'Yes' : 'No', String(e.children ?? 0)]) {
      await expect(row).toContainText(value);
    }
  }
  await expect(c.employeeCount).toHaveText(`${scenario.data.employees.length} employees`);
  await expect(c.allReady).toBeVisible();
  await evidence(page, $testInfo, 'proposal census');
  saveRunState({ proposalCensusReady: true });
});

// ---------- Step 3: Plans to Quote ----------

When('no bundle is picked', async () => {
  const p = plans();
  if (await p.clearAllButton.isEnabled()) await p.clearAllButton.click();
  await expect(p.clearAllButton).toBeDisabled();
});

// {PROSPECT} in the message stands for the prospect's group name from the test data.
Then('the proposal shows {string} under "Please review before continuing"', async ({ page, $testInfo }, message: string) => {
  const text = message.replace('{PROSPECT}', scenario.data.prospect.groupName);
  await expect(plans().reviewMessage).toBeVisible();
  await expect(page.getByText(text, { exact: true })).toBeVisible();
  await evidence(page, $testInfo, 'please review');
});

Given('the prospect of this run was saved', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'proposalId', 'Saving the prospect details');
});

When('the agent picks the bundles from the test data', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'proposalCensusReady', 'Adding the proposal employees');
  const p = plans();
  if (await p.clearAllButton.isEnabled()) await p.clearAllButton.click();
  for (const name of scenario.data.bundles) await p.addBundle(name);
});

Then('the selection shows {string}', async ({ page, $testInfo }, text: string) => {
  await expect(plans().selectionSummary).toContainText(text);
  await evidence(page, $testInfo, 'bundles picked');
  saveRunState({ proposalBundlesPicked: true });
});

// ---------- Step 4: Rates & Pricing ----------

Then('Molli Health prices every employee', async ({ page, $testInfo }) => {
  requireFromRun($testInfo, 'proposalBundlesPicked', 'Picking the bundles');
  const r = rates();
  const employees = scenario.data.employees.length;
  // Molli Health prices one member at a time, and the page stops asking for the rates after a few seconds,
  // so the rates are read from the portal API on each reload until they are calculated
  $testInfo.setTimeout($testInfo.timeout + 300_000);
  let api = await r.loadRates();
  await expect.poll(async () => {
    api = await r.loadRates();
    return `${api.ratesStatus} ${api.externalQuotesDone} of ${api.externalQuotesTotal}`;
  // NOT_CALCULATED: the calculation has not started yet
  }, { message: 'Rates status from the portal API', intervals: [15_000], timeout: 240_000 }).not.toMatch(/^(NOT_CALCULATED|CALCULATING)/);
  expect(api.ratesStatus, `Rates status, failure reason: ${api.ratesFailureReason}`).toBe('CALCULATED');
  expect(api.ratesFailureReason, 'Rates failure reason').toBeNull();
  expect(api.externalQuotesTotal, 'Members sent to Molli Health').toBe(employees);
  expect(api.externalQuotesDone, 'Members priced by Molli Health').toBe(employees);
  expect(api.memberCount, 'Members in the rates').toBe(employees);
  expect(api.issues, 'Members Molli Health could not price').toEqual([]);
  await expect(r.ratesRetrieved, 'Rates retrieved from Molli Health').toBeVisible({ timeout: 60_000 });
  await expect(r.membersPriced).toHaveText(`${employees} members priced by Molli Health`);
  await evidence(page, $testInfo, 'rates retrieved');
});

Then('every picked bundle is priced and the lowest-cost one is shown as a monthly group total', async () => {
  const r = rates();
  const bundles: string[] = scenario.data.bundles;
  await expect(r.pricedBundles).toHaveCount(bundles.length);
  for (const name of bundles) await expect(r.pricedBundle(name), `Bundle "${name}" priced`).toHaveCount(1);
  const card = await r.lowestCostCard.innerText();
  const total = card.match(/\$[\d,]+\.\d{2}/)?.[0];
  expect(total, `Lowest-cost card shows a monthly total: "${card}"`).toBeTruthy();
  expect(bundles.some((b) => card.includes(b)), `Lowest-cost option is one of the picked bundles: "${card}"`).toBe(true);
  // The page shows the same bundle totals the portal API sends
  const api = await r.loadRates();
  const employees = scenario.data.employees.length;
  expect(api.bundles.map((b) => b.displayName).sort(), 'Bundles priced by the API').toEqual([...bundles].sort());
  for (const b of api.bundles) {
    expect(b.incomplete, `Bundle "${b.displayName}" fully priced`).toBe(false);
    expect(b.memberCount, `Members in bundle "${b.displayName}"`).toBe(employees);
  }
  const shown = api.bundles.find((b) => card.includes(b.displayName));
  const apiTotal = `$${shown?.monthlyTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  expect(total, `Lowest-cost total of "${shown?.displayName}" matches the API`).toBe(apiTotal);
  saveRunState({ lowestMonthlyTotal: total });
});

Then('the pricing can be viewed by plan, by member and for voluntary plans', async () => {
  const r = rates();
  await expect(r.byPlanTab).toBeVisible();
  await expect(r.byMemberTab).toBeVisible();
  await expect(r.voluntaryTab).toBeVisible();
});

// ---------- Step 5: Proposal Document ----------

Then('the L&S Trust template is chosen with every section included', async ({ page, $testInfo }) => {
  const d = documentStep();
  await expect(d.lsTrustTemplate).toBeChecked();
  for (const name of ProposalDocumentPage.SECTIONS) await expect(d.section(name), `Section "${name}" included`).toBeChecked();
  await evidence(page, $testInfo, 'proposal document');
});

Then("the cover message names the prospect and the contact details are the agent's", async () => {
  const d = documentStep();
  await expect(d.coverMessage).toHaveValue(new RegExp(scenario.data.prospect.groupName));
  await expect(d.contactNameInput).toHaveValue(agentName());
  await expect(d.contactEmailInput).toHaveValue(agentEmail());
});

Then('a PDF and an editable PowerPoint will be created', async () => {
  const d = documentStep();
  await expect(d.pdfFile).toBeChecked();
  await expect(d.powerPointFile).toBeChecked();
  await expect(d.lockNote).toBeVisible();
});

Then('the cover preview shows the prospect, the employees quoted and the effective date', async () => {
  const cover = documentStep().coverPreview;
  const n = scenario.data.employees.length;
  await expect(cover).toContainText(scenario.data.prospect.groupName);
  await expect(cover).toContainText(`${n} employees on the census, ${n} quoted`);
  await expect(cover).toContainText(longDate(effectiveDate()));
});

When('the agent creates the proposal files with Next', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'lowestMonthlyTotal', 'Getting the rates');
  onlyOncePerRun($testInfo, 'proposalFilesCreatedAt', 'Creating the proposal files');
  saveRunState({ proposalFilesCreatedAt: new Date().toISOString() });
  await documentStep().nextButton.click();
});

// ---------- Step 6: Review & Send ----------

Then('the proposal summary shows the prospect, dates, members quoted, group total and template', async ({ page, $testInfo }) => {
  requireFromRun($testInfo, 'proposalFilesCreatedAt', 'Creating the proposal files');
  const r = reviewAndSend();
  const n = scenario.data.employees.length;
  await expect(r.summary('Prospect')).toContainText(scenario.data.prospect.groupName);
  await expect(r.summary('Effective Date')).toContainText(mdy(effectiveDate()));
  await expect(r.summary('Valid Until')).toContainText(mdy(validUntil()));
  await expect(r.summary('Members Quoted')).toContainText(`${n} of ${n}`);
  await expect(r.summary('Major Medical Group Total')).toContainText(`${readRunState().lowestMonthlyTotal} / month`);
  await expect(r.summary('Template')).toContainText('L&S Trust');
  await evidence(page, $testInfo, 'review and send');
});

Then('the PDF and PowerPoint files are named after the prospect and the effective month', async () => {
  const r = reviewAndSend();
  await expect(r.pdfFile).toContainText(`${proposalFileName()}.pdf`);
  await expect(r.powerPointFile).toContainText(`${proposalFileName()}.pptx`);
});

Then('the email goes to the prospect contact with the agent in copy and both files attached', async () => {
  const r = reviewAndSend();
  // Each address chip starts with an initial
  await expect(r.toChips).toHaveCount(1);
  await expect(r.toChips).toContainText(scenario.data.prospect.contact.email);
  await expect(r.ccChips).toHaveCount(1);
  await expect(r.ccChips).toContainText(agentEmail());
  await expect(r.subjectInput).toHaveValue(proposalSubject());
  await expect(r.messageInput).toHaveValue(new RegExp(`^Hi ${scenario.data.prospect.contact.firstName},`));
  await expect(r.attachPdf).toBeChecked();
  await expect(r.attachPowerPoint).toBeChecked();
});

Then('nothing has been sent for this version yet', async () => {
  await expect(reviewAndSend().nothingSentYet).toBeVisible();
});

When('the agent sends the proposal', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'proposalFilesCreatedAt', 'Creating the proposal files');
  onlyOncePerRun($testInfo, 'proposalSentAt', 'Sending the proposal');
  saveRunState({ proposalSentAt: new Date().toISOString() });
  await reviewAndSend().sendProposalButton.click();
});

Then('Proposal Sent confirms that the prospect contact will get the PDF and PowerPoint', async ({ page, $testInfo }) => {
  const r = reviewAndSend();
  const pr = scenario.data.prospect;
  await expect(page, 'Send Proposal opens the sent page').toHaveURL(/\/proposals\/sent\/[0-9a-f-]{36}/, { timeout: 60000 });
  await expect(r.sentHeading).toContainText('Proposal Sent');
  await expect(r.sentHeading).toContainText(`${pr.contact.firstName} ${pr.contact.lastName} at ${pr.groupName} will get an email with the proposal PDF and PowerPoint attached.`);
  await evidence(page, $testInfo, 'proposal sent');
});

Given('the proposal of this run was sent', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'proposalSentAt', 'Sending the proposal');
});

Then('the prospect contact receives the proposal email with the PDF and PowerPoint attached', async ({ $testInfo }) => {
  const sentAt = new Date(requireFromRun($testInfo, 'proposalSentAt', 'Sending the proposal'));
  const mail = await waitForMessage(scenario.data.prospect.contact.email, proposalSubject(), sentAt);
  expect(mail.subject).toBe(proposalSubject());
  expect(mail.text, 'Email greets the prospect contact').toContain(`Hi ${scenario.data.prospect.contact.firstName},`);
  // Emailed files are named proposal-<date time>
  expect(mail.attachments.filter((a) => a.endsWith('.pdf')), `One PDF attached: ${mail.attachments}`).toHaveLength(1);
  expect(mail.attachments.filter((a) => a.endsWith('.pptx')), `One PowerPoint attached: ${mail.attachments}`).toHaveLength(1);
  await $testInfo.attach('proposal email', { body: `${mail.subject}\nAttachments: ${mail.attachments.join(', ')}\n\n${mail.text}`, contentType: 'text/plain' });
});

// ---------- Proposal Details ----------

When('the agent opens the proposal details', async ({ $testInfo }) => {
  await details().open(proposalId($testInfo));
});

Then('the proposal details show status {string}, version {int} and the effective date', async ({ page, $testInfo }, status: string, version: number) => {
  const d = details();
  await expect(d.groupName).toContainText(scenario.data.prospect.groupName);
  await expect(d.status).toHaveText(new RegExp(`^${status}$`, 'i'));
  await expect(d.effective).toContainText(mdy(effectiveDate()));
  await expect(d.version).toContainText(`Version ${version}`);
  await expect(d.downloadPdfButton).toBeVisible();
  await expect(d.downloadPowerPointButton).toBeVisible();
  await expect(d.editAndRequoteButton).toBeVisible();
  await evidence(page, $testInfo, 'proposal details');
});

Then('the proposal information shows the agent, agency, proposal number, prospect contact, dates, members and lowest total', async () => {
  const d = details();
  const pr = scenario.data.prospect;
  await expect(d.detail('Agent')).toContainText(agentName());
  await expect(d.detail('Agency')).toContainText(scenario.data.agency.agencyName);
  await expect(d.detail('Proposal Number')).toContainText(/PR\d+/);
  await expect(d.detail('Prospect Contact')).toContainText(`${pr.contact.firstName} ${pr.contact.lastName}`);
  await expect(d.detail('Effective Date')).toContainText(mdy(effectiveDate()));
  await expect(d.detail('Valid Until')).toContainText(mdy(validUntil()));
  await expect(d.detail('Members Quoted')).toContainText(String(scenario.data.employees.length));
  await expect(d.detail('Lowest Monthly Total')).toContainText(readRunState().lowestMonthlyTotal);
});

Then('the email history shows the proposal email to the prospect with the agent in copy and both files', async () => {
  const email = details().firstEmail;
  await expect(email).toContainText(proposalSubject());
  await expect(email).toContainText(scenario.data.prospect.contact.email);
  await expect(email).toContainText(agentEmail());
  await expect(email).toContainText('PDF');
  await expect(email).toContainText('PowerPoint');
});
