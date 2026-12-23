import { test } from '../../../main/fixtures';
import path from 'path';
import { expect } from '@playwright/test';
import { createBdd, DataTable } from 'playwright-bdd';
import {
  AgentAgencyPage, AgentBackgroundPage, AgentRecordPage, AgentInformationPage, AgentInviteSuccessPage, AgentLicensePage, AgentOnboardingCompletePage,
  AgentTermsPage, ProducersPage,
} from '../../pages/lstrust/producer-pages';
import { PortalShell, WelcomeModal } from '../../pages/lstrust/auth-pages';
import { portalAdmin } from '../../support/lstrust/credentials';
import { waitForMessage } from '../../support/lstrust/mailbox';
import { readRunState, resolveString, saveRunState } from '../../support/lstrust/test-data';
import { clickUntilUrl, evidence, onlyOncePerRun, pageObject, requireFromRun, scenario, signIn, signInCreatedUser } from './common.steps';

const { Given, When, Then } = createBdd(test);

const producers = () => pageObject<ProducersPage>('Producers Page');
const agentInfo = () => pageObject<AgentInformationPage>('Agent Information Page');
const license = () => pageObject<AgentLicensePage>('Agent License and E&O Page');
const agency = () => pageObject<AgentAgencyPage>('Agent Agency Information Page');
const background = () => pageObject<AgentBackgroundPage>('Agent Background Page');
const terms = () => pageObject<AgentTermsPage>('Agent Terms and Conditions Page');
const file = (key: string) => path.resolve(process.cwd(), scenario.data.files[key]);
const agentFieldId = (field: string) => {
  const id = AgentInformationPage.FIELDS[field];
  if (!id) throw new Error(`Unknown agent field "${field}"`);
  return id;
};
const STEP_PATH: Record<string, string> = {
  'Agent Information': '', 'License and E&O': 'license/', 'Agency Information': 'agency-information/', Background: 'background/', 'Terms & Conditions': 'terms-conditions/',
};

When('the Portal Admin opens Add Agent', async ({ page }) => {
  await producers().open();
  await clickUntilUrl(page, producers().addAgentButton, /\/agentflow$/);
  await expect(agentInfo().npnInput).toBeVisible();
});

Then('the onboarding stepper shows these steps:', async ({ page, $testInfo }, table: DataTable) => {
  const a = agentInfo();
  const tabs = [a.agentInformationTab, a.licenseAndEoTab, a.agencyInformationTab, a.backgroundTab, a.termsTab];
  const rows = table.hashes();
  for (let i = 0; i < rows.length; i++) await expect(tabs[i]).toHaveText(new RegExp(rows[i].step.replace(/\s+/g, '\\s*').replace(/&/g, '&')));
  await evidence(page, $testInfo, 'add agent page');
});

Then('these agent fields are displayed with their mandatory markers:', async ({ page }, table: DataTable) => {
  const a = agentInfo();
  for (const row of table.hashes()) {
    const id = agentFieldId(row.field);
    const label = page.locator(`label[for="${id}"]`).first();
    await expect(label, `Label "${row.field}"`).toBeVisible();
    await expect(label).toContainText(row.field.replace(/ \(include.*$/, ''));
    const marker = a.requiredMarker(id).first();
    if (row.mandatory === 'yes') await expect(marker, `"${row.field}" is marked mandatory (*)`).toBeVisible();
    else await expect(a.requiredMarker(id), `"${row.field}" is optional (no *)`).toHaveCount(0);
  }
  await expect(a.principalAgentYes).toBeVisible();
  await expect(a.principalAgentNo).toBeVisible();
  await expect(a.lineOfBusinessGroup).toBeVisible();
  await expect(a.lineOfBusinessIndividual).toBeVisible();
  await expect(a.agentLogoUpload).toContainText('supported formats: .png, .jpg, .jpeg');
});

Then('the {string}, {string} and {string} sections are displayed', async ({}, a: string, b: string, c: string) => {
  const p = agentInfo();
  await expect(p.brandingSection).toHaveText(a);
  await expect(p.businessAddressSection).toHaveText(b);
  await expect(p.mailingAddressSection).toHaveText(c);
});

When('the Portal Admin saves the agent without entering any details', async () => {
  await agentInfo().saveAndSendButton.click();
});

Then('{string} is shown for these agent fields:', async ({ page, $testInfo }, message: string, table: DataTable) => {
  for (const row of table.hashes()) {
    await expect(agentInfo().fieldError(agentFieldId(row.field)), `Message under "${row.field}"`).toHaveText(message);
  }
  await evidence(page, $testInfo, 'agent required fields');
});

Then('the Add Agent page is still displayed', async ({ page }) => {
  await expect(page, 'The agent must not be saved').toHaveURL(/\/agentflow$/);
  await expect(agentInfo().saveAndSendButton).toBeVisible();
});

When('the Portal Admin enters {string} in the agent field {string} and saves the agent', async ({}, raw: string, field: string) => {
  const a = agentInfo();
  const value = resolveString(raw);
  if (field === 'Date of Birth') await a.enterDate(a.dateOfBirthInput, value);
  else await a.enterAndLeave(a.inputFor(field), value);
  await a.saveAndSendButton.click();
});

Then('the agent field {string} shows the message {string}', async ({ page, $testInfo }, field: string, message: string) => {
  await expect(agentInfo().fieldError(agentFieldId(field)), `Message under "${field}"`).toHaveText(message);
  await evidence(page, $testInfo, `${field} message`);
});

When('the Portal Admin enters the email of an existing portal user as the agent email', async () => {
  const a = agentInfo();
  await a.enterAndLeave(a.emailInput, scenario.data.existingUserEmail);
});

When('the Portal Admin enters valid details for a new principal agent', async ({ page, $testInfo }) => {
  await agentInfo().fillNewAgent(scenario.data.agent, file('logo'));
  await expect(agentInfo().agentLogoUpload).toContainText('Upload complete', { timeout: 60000 });
  await evidence(page, $testInfo, 'new agent details entered');
});

Then('the entered agent details are kept in the form', async () => {
  const a = agentInfo();
  const g = scenario.data.agent;
  await expect(a.principalAgentYes).toBeChecked();
  await expect(a.npnInput).toHaveValue(g.npn);
  await expect(a.firstNameInput).toHaveValue(g.firstName);
  await expect(a.lastNameInput).toHaveValue(g.lastName);
  await expect(a.dateOfBirthInput).toHaveValue(g.dateOfBirth);
  await expect(a.emailInput).toHaveValue(g.email);
  await expect(a.mobilePhoneInput).toHaveValue(/\(912\) 555-2450/);
  await expect(a.websiteSuffixInput).toHaveValue(g.websiteSuffix);
  await expect(a.stateSelect).toContainText(g.state);
  await expect(a.sameAsBusinessAddress).toBeChecked();
  await expect(a.mailCityInput).toHaveValue(g.city);
  await expect(a.lineOfBusinessGroup).toBeChecked();
  for (const id of Object.values(AgentInformationPage.FIELDS)) await expect(a.fieldError(id)).toHaveCount(0);
});

When('the Portal Admin saves the agent and sends the invitation', async ({ page, $testInfo }) => {
  onlyOncePerRun($testInfo, 'agentCreatedAt', 'Adding the agent');
  const createdAt = new Date();
  await agentInfo().saveAndSendButton.click();
  await expect(page, 'Save and Send Invitation opens the success page').toHaveURL(/\/agentflow\/invite-onboard-success/, { timeout: 60000 });
  const g = scenario.data.agent;
  saveRunState({ agentEmail: g.email, agentNpn: g.npn, agentSuffix: g.websiteSuffix, agentCreatedAt: createdAt.toISOString() });
});

Then('the agent success page confirms the invitation to onboard', async ({ page, $testInfo }) => {
  const s = pageObject<AgentInviteSuccessPage>('Agent Invite Success Page');
  await expect(s.successTitle).toBeVisible();
  await expect(s.message).toBeVisible();
  await expect(s.proceedToHomeButton).toBeVisible();
  await evidence(page, $testInfo, 'agent invited');
});

Then('the new agent is listed in All Agents with status {string}', async ({ page, $testInfo }, status: string) => {
  const g = scenario.data.agent;
  await producers().open();
  await producers().searchAgent(g.lastName, g.npn);
  const row = producers().agentRow(`${g.lastName}, ${g.firstName}`, g.npn);
  await expect(row, 'New agent row').toHaveCount(1, { timeout: 30000 });
  await expect(row).toContainText(new RegExp(status, 'i'));
  await expect(row).toContainText('Yes');
  const href = await row.getByRole('link', { name: `${g.lastName}, ${g.firstName}`, exact: true }).getAttribute('href');
  saveRunState({ agentRecord: href });
  await evidence(page, $testInfo, 'agent listed');
});

Then("the agent receives the email {string} with a link on the agent's own website suffix", async ({}, subject: string) => {
  const s = readRunState();
  const mail = await waitForMessage(s.agentEmail, subject, new Date(s.agentCreatedAt));
  expect(mail.links.some((l) => l.includes(`/${s.agentSuffix}/onboarding-invitation?`)), 'Invitation link uses the agent website suffix').toBeTruthy();
});

Then('the agent receives the email {string}', async ({ $testInfo }, subject: string) => {
  const s = readRunState();
  if (/onboarding complete/i.test(subject)) requireFromRun($testInfo, 'agentOnboarded', 'Completing the producer onboarding');
  await waitForMessage(s.agentEmail, subject, new Date(s.agentCreatedAt));
});

Given('the agent created earlier in this run', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'agentEmail', 'Adding the agent');
});

// Each attempt gets its own email, NPN and suffix so a retry isn't refused as a duplicate
const attempt = (retry: number) => (retry ? `r${retry}` : '');
// NPN prefixes: 91 second agent, 92 this agent, 94 e2e agent, 95 downline agency
const OTHER_NPN_PREFIX = ['93', '96', '97'];

When('the Portal Admin enters valid details for another agent with the same website suffix and saves', async ({ $testInfo }) => {
  const s = readRunState();
  const other = { ...scenario.data.agent, firstName: 'Nora', lastName: 'Quinn', npn: s.agentNpn.replace(/^92/, OTHER_NPN_PREFIX[$testInfo.retry] ?? '98'), email: scenario.data.agent.email.replace('+agent', `+agentdup${attempt($testInfo.retry)}`), websiteSuffix: s.agentSuffix };
  await agentInfo().fillNewAgent(other, file('logo'));
  await agentInfo().saveAndSendButton.click();
});

When('the Portal Admin enters valid details for another agent with the same NPN and saves', async ({ $testInfo }) => {
  const s = readRunState();
  const other = { ...scenario.data.agent, firstName: 'Nora', lastName: 'Quinn', npn: s.agentNpn, email: scenario.data.agent.email.replace('+agent', `+agentnpn${attempt($testInfo.retry)}`), websiteSuffix: `${s.agentSuffix}-npn${attempt($testInfo.retry)}` };
  await agentInfo().fillNewAgent(other, file('logo'));
  await agentInfo().saveAndSendButton.click();
});

Then('the onboarding opens on Agent Information with the details entered by the Portal Admin', async ({ page, $testInfo }) => {
  const a = agentInfo();
  const g = scenario.data.agent;
  await expect(page).toHaveURL(/\/agentflow\/[0-9a-f-]{36}$/, { timeout: 60000 });
  saveRunState({ agentUid: page.url().split('/').pop() });
  await expect(pageObject<PortalShell>('Portal Shell').userRole).toHaveText('Principal Agent');
  await expect(a.npnInput).toHaveValue(g.npn);
  await expect(a.firstNameInput).toHaveValue(g.firstName);
  await expect(a.lastNameInput).toHaveValue(g.lastName);
  await expect(a.emailInput).toHaveValue(g.email);
  await expect(a.websiteSuffixInput).toHaveValue(g.websiteSuffix);
  await expect(a.nextButton).toBeEnabled();
  await evidence(page, $testInfo, 'agent step 1');
});

Given('the agent of this run is signed in', async ({ page, $testInfo }) => {
  requireFromRun($testInfo, 'agentEmail', 'Adding the agent');
  requireFromRun($testInfo, 'agentActivated', 'The agent activation');
  requireFromRun($testInfo, 'agentUid', 'The agent activation');
  await signInCreatedUser(page, readRunState().agentEmail);
  await expect(pageObject<PortalShell>('Portal Shell').userRole).toHaveText('Principal Agent');
});

When('the agent opens onboarding step {string}', async ({ page }, step: string) => {
  await page.goto(`/agentflow/${STEP_PATH[step]}${readRunState().agentUid}`);
  await pageObject<WelcomeModal>('Welcome Modal').dismissIfShown();
  await expect(page.getByRole('button', { name: step === 'Terms & Conditions' ? 'Submit' : 'Next', exact: true })).toBeVisible({ timeout: 60000 });
});

Then('the onboarding opens on step {string}', async ({ page, $testInfo }, step: string) => {
  await expect(page).toHaveURL(new RegExp(`/agentflow/${STEP_PATH[step]}${readRunState().agentUid}`), { timeout: 60000 });
  await evidence(page, $testInfo, `agent step ${step}`);
});

When('the agent enters the alternate phone from the test data', async () => {
  const input = agentInfo().alternatePhoneInput;
  await input.click();
  await input.press('ControlOrMeta+a');
  await input.press('Backspace');
  await input.pressSequentially(scenario.data.agent.alternatePhone);
});

Then('the Portal Admin sees the alternate phone on the agent record', async ({ page, $testInfo }) => {
  await signIn(page, portalAdmin());
  const r = pageObject<AgentRecordPage>('Agent Record Page');
  await r.open(requireFromRun($testInfo, 'agentRecord', 'Listing the new agent in All Agents'));
  await expect(r.alternatePhone).toHaveText(scenario.data.agent.alternatePhone.replace(/^(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3'));
  await evidence(page, $testInfo, 'alternate phone on agent record');
});

When('the agent clicks Next', async () => {
  await license().nextButton.click();
});

Then('License and E&O shows the licence table, the E&O fields and the coverage question', async ({ page, $testInfo }) => {
  const l = license();
  await expect(l.licenseSectionHeading).toHaveText('License Information');
  await expect(l.licenseHint).toBeVisible();
  await expect(l.addLicensesButton).toBeEnabled();
  for (const col of ['License Entity', 'License Category', 'License State', 'License Type', 'License Number', 'Effective Date', 'Expiration Date']) {
    await expect(page.getByTestId('licenseInformationTable_thead')).toContainText(col);
  }
  await expect(l.eoSection).toHaveText('E&O Information');
  for (const loc of [l.eoCarrierNameInput, l.eoPolicyNumberInput, l.policyholderInput, l.eoEffectiveDateInput, l.eoExpirationDateInput]) await expect(loc).toBeEditable();
  await expect(l.coverageQuestion).toBeVisible();
  await expect(l.eoDocumentsUpload).toContainText('Upload Evidence of Coverage');
  await evidence(page, $testInfo, 'license and E&O step');
});

When('the agent clicks Next on License and E&O without entering anything', async () => {
  await license().nextButton.click();
});

Then('{string} is shown for these E&O fields:', async ({ page, $testInfo }, message: string, table: DataTable) => {
  for (const row of table.hashes()) await expect(license().fieldError(row.field), `Message under ${row.field}`).toHaveText(message);
  await expect(page).toHaveURL(/\/agentflow\/license\//);
  await evidence(page, $testInfo, 'license and E&O required');
});

When('the agent opens Add Licenses', async () => {
  await license().addLicensesButton.click();
  await expect(license().licenseDialog).toBeVisible();
});

Then('the Add License dialog shows License Category, Entity, State, Type, Number and dates', async ({ page, $testInfo }) => {
  const l = license();
  await expect(l.licenseDialog).toContainText('Add License');
  await expect(l.residentRadio).toBeVisible();
  await expect(l.nonResidentRadio).toBeVisible();
  await expect(l.licenseEntitySelect).toBeVisible();
  await expect(l.licenseStateSelect).toBeVisible();
  await expect(l.licenseTypeSelect).toContainText('A&H');
  await expect(l.licenseNumberInput).toBeEditable();
  await expect(l.licenseEffectiveDateInput).toBeEditable();
  await expect(l.licenseExpirationDateInput).toBeEditable();
  await evidence(page, $testInfo, 'add license dialog');
});

Then('the Add License dialog Save button stays disabled until the licence is complete', async () => {
  const l = license();
  await expect(l.dialogSaveButton).toBeDisabled();
  await l.residentRadio.check({ force: true });
  await l.chooseOption(l.licenseEntitySelect, scenario.data.license.entity);
  await expect(l.dialogSaveButton, 'Save stays disabled without state, number and dates').toBeDisabled();
  await l.licenseDialog.getByText('Add License', { exact: true }).click();
  await l.dialogCancelButton.click();
  await expect(l.page.getByText('If you leave now, you will lose your unsaved changes. Are you sure you wish to continue?', { exact: true }), 'Cancel warns about unsaved changes').toBeVisible();
  await l.leaveWarningYesButton.click();
  await expect(l.licenseDialog).toBeHidden();
  await expect(l.licenseRows).toHaveCount(0);
});

/** A licence from the test data with other dates (MM-DD-YYYY). */
async function enterLicenceDates(effectiveDate: string, expirationDate: string): Promise<void> {
  const l = license();
  await l.fillLicenseDialog({ ...scenario.data.license, effectiveDate, expirationDate });
  await l.licenseDialog.getByText('Add License', { exact: true }).click();
}

When('the agent enters a licence that expired last year', async () => {
  const year = new Date().getFullYear() - 1;
  await enterLicenceDates(`01-01-${year - 1}`, `01-01-${year}`);
});

When('the agent enters a licence that expires before its effective date', async () => {
  const year = new Date().getFullYear() + 1;
  await enterLicenceDates(`06-01-${year}`, `03-01-${year}`);
});

Then('the licence dialog shows {string} and Save stays disabled', async ({ page, $testInfo }, message: string) => {
  const l = license();
  await expect(l.licenseDialog.getByText(message, { exact: true })).toBeVisible();
  await expect(l.dialogSaveButton).toBeDisabled();
  await evidence(page, $testInfo, message);
});

When('the agent closes Add Licenses without saving', async () => {
  const l = license();
  await l.dialogCancelButton.click();
  await l.leaveWarningYesButton.click();
  await expect(l.licenseDialog).toBeHidden();
});

When('the agent uploads {string} as the E&O evidence', async ({}, fileName: string) => {
  await license().eoDocumentsUpload.locator('input[type="file"]').setInputFiles(path.resolve('src/test/resources/test-files', fileName));
});

Then('the E&O upload shows {string}', async ({ page, $testInfo }, message: string) => {
  await expect(license().eoDocumentsUpload.getByText(message, { exact: true })).toBeVisible();
  await evidence(page, $testInfo, 'E&O upload refused');
});

Then('the E&O upload lists {string}', async ({}, hint: string) => {
  await expect(license().page.getByText(hint, { exact: true }).last()).toBeVisible();
});

When('the agent adds the resident licence from the test data', async ({ page, $testInfo }) => {
  const l = license();
  await l.addLicensesButton.click();
  await l.fillLicenseDialog(scenario.data.license);
  await l.licenseDialog.getByText('License Number', { exact: true }).click();
  await expect(l.dialogSaveButton).toBeEnabled();
  await evidence(page, $testInfo, 'licence entered');
  await l.dialogSaveButton.click();
  await expect(l.licenseDialog).toBeHidden();
});

Then('the licence is listed with category {string}, type {string} and its number and dates', async ({}, category: string, type: string) => {
  const l = license();
  const lic = scenario.data.license;
  const row = l.licenseRows.filter({ hasText: lic.number });
  await expect(row).toHaveCount(1);
  for (const text of [lic.entity, category, lic.state, type, lic.number, lic.effectiveDate.replace(/-/g, '/'), lic.expirationDate.replace(/-/g, '/')]) {
    await expect(row).toContainText(text);
  }
});

When('the agent enters the E&O coverage and uploads the evidence of coverage', async ({ page, $testInfo }) => {
  const l = license();
  await l.fillEo(scenario.data.eo, file('evidenceOfCoverage'));
  await expect(l.eoDocumentsUpload).toContainText('Upload complete', { timeout: 60000 });
  await expect(l.coverageYes).toBeChecked();
  await evidence(page, $testInfo, 'E&O entered');
});

Then('Agency Information shows the agency, admin, address, banking and W9 sections', async ({ page, $testInfo }) => {
  const a = agency();
  await expect(a.agencyNameInput).toBeEditable();
  await expect(a.agencyAdminSection).toHaveText('Agency Admin Information');
  await expect(a.businessAddressSection).toHaveText('Business Address Information');
  await expect(a.bankingSection).toHaveText('Banking Information');
  await expect(a.w9Section).toHaveText('W9 Information');
  await expect(a.sameAsPrincipalAgent).toBeVisible();
  await expect(a.agencyLogoUpload).toBeVisible();
  await evidence(page, $testInfo, 'agency information step');
});

Then('{string} is shown for these agency fields:', async ({ page, $testInfo }, message: string, table: DataTable) => {
  for (const row of table.hashes()) await expect(agency().fieldError(row.field), `Message under ${row.field}`).toHaveText(message);
  await expect(page).toHaveURL(/\/agentflow\/agency-information\//);
  await evidence(page, $testInfo, 'agency required');
});

When('the agent ticks Same as Principal Agent', async () => {
  await agency().sameAsPrincipalAgent.check({ force: true });
});

Then('the agency admin details are copied from the agent', async () => {
  const a = agency();
  const g = scenario.data.agent;
  await expect(a.adminFirstNameInput).toHaveValue(g.firstName);
  await expect(a.adminLastNameInput).toHaveValue(g.lastName);
  await expect(a.adminEmailInput).toHaveValue(g.email);
  await expect(a.fieldError('contactFirstName')).toHaveCount(0);
});

When('the agent completes Agency Information from the test data', async ({ page, $testInfo }) => {
  const a = agency();
  await a.fillAgency(scenario.data.agency, file('logo'), file('w9'));
  await expect(a.w9Upload).toContainText('Upload complete', { timeout: 60000 });
  await expect(a.agencyLogoUpload).toContainText('Upload complete', { timeout: 60000 });
  await expect(a.accountNumberInput).not.toHaveValue(scenario.data.agency.accountNumber);
  await evidence(page, $testInfo, 'agency information entered');
});

Then('each of the {int} background questions shows {string}', async ({ page, $testInfo }, n: number, message: string) => {
  // The form can finish loading after Next and clear the messages, so Next is clicked again then
  await expect(async () => {
    if ((await background().requiredMessages.count()) !== n) await background().nextButton.click();
    await expect(background().requiredMessages).toHaveCount(n, { timeout: 5000 });
  }, 'Every background question shows a message').toPass({ timeout: 40000 });
  await expect(background().requiredMessages.first()).toHaveText(message);
  await evidence(page, $testInfo, 'background required');
});

When(/^the (?:agent|Portal Admin) answers "(Yes|No)" to every background question$/, async ({}, answer: string) => {
  const b = background();
  for (let q = 1; q <= 5; q++) {
    await (answer === 'No' ? b.noAnswer(q) : b.page.locator(`label[for="answer_${q}_yes"]`)).click();
  }
  await expect(b.requiredMessages).toHaveCount(0);
});

Then('Submit is disabled and the reviewed tick-box is locked until the documents are reviewed', async ({ page, $testInfo }) => {
  const t = terms();
  await expect(t.reviewAgreementsHeading).toHaveText('Review Producer Agreements');
  await expect(t.reviewAllDocumentsButton).toBeEnabled();
  await expect(t.reviewedCheckbox).toBeDisabled();
  await expect(t.acknowledgementTitles).toHaveText(['Background Information.', 'Consent to Electronic Communications and Signatures.', 'W9 Certification.']);
  await expect(t.submitButton).toBeDisabled();
  await evidence(page, $testInfo, 'terms before review');
});

When('the agent reviews all producer agreements', async () => {
  const docs = await terms().reviewAllDocuments();
  expect(docs.length, 'At least one producer agreement to review').toBeGreaterThan(0);
  await expect(terms().reviewedCheckbox).toBeEnabled();
});

When('the agent accepts every acknowledgement', async () => {
  const t = terms();
  await t.reviewedLabel.click();
  for (let i = 1; i <= 3; i++) await t.acknowledgement(i).click();
  await expect(t.reviewedCheckbox).toBeChecked();
});

When('the agent chooses to type the e-signature and types {string}', async ({}, name: string) => {
  const t = terms();
  await t.typeSignatureOption.click();
  await t.enterAndLeave(t.signatureNameInput, name);
});

Then('the signature shows the message {string} and Submit stays disabled', async ({ page, $testInfo }, message: string) => {
  const t = terms();
  await expect(t.fieldError('typedSignatureName')).toHaveText(message);
  await expect(t.signatureExpectedName).toHaveText(scenario.data.signatureName);
  await expect(t.submitButton).toBeDisabled();
  await evidence(page, $testInfo, 'signature mismatch');
});

When('the agent types the signature name from the test data', async () => {
  const t = terms();
  // The name box only appears once "I will type my e-signature" is chosen.
  if (!(await t.signatureNameInput.isVisible())) await t.typeSignatureOption.click();
  await t.enterAndLeave(t.signatureNameInput, scenario.data.signatureName);
});

Then('Submit is enabled', async ({ page, $testInfo }) => {
  await expect(terms().fieldError('typedSignatureName')).toHaveCount(0);
  await expect(terms().submitButton).toBeEnabled();
  await evidence(page, $testInfo, 'terms signed');
});

When('the agent submits the onboarding', async () => {
  await terms().submitButton.click();
});

Then(/^the onboarding complete page congratulates the (agent|second agent)$/, async ({ page, $testInfo }, who: string) => {
  const c = pageObject<AgentOnboardingCompletePage>('Agent Onboarding Complete Page');
  await expect(page).toHaveURL(/\/agentflow\/congratulations\//, { timeout: 90000 });
  await expect(c.successTitle).toBeVisible();
  await expect(c.congratulations).toBeVisible();
  await expect(c.confirmationEmailNote).toBeVisible();
  await expect(c.producerPortalButton.first()).toBeVisible();
  await evidence(page, $testInfo, 'onboarding complete');
  saveRunState({ [who === 'agent' ? 'agentOnboarded' : 'secondAgentOnboarded']: true }, { userStatusChanged: true });
});

Then('the Portal Admin sees the agent in All Agents with status {string}', async ({ page, $testInfo }, status: string) => {
  await signIn(page, portalAdmin());
  const g = scenario.data.agent;
  await producers().open();
  await producers().searchAgent(g.lastName, g.npn);
  const row = producers().agentRow(`${g.lastName}, ${g.firstName}`, g.npn);
  await expect(row, 'Agent row after onboarding').toHaveCount(1, { timeout: 30000 });
  await expect(row).toContainText(new RegExp(status, 'i'));
  await expect(row).toContainText(scenario.data.agency.agencyName);
  await evidence(page, $testInfo, 'agent active');
});

Given('the agent onboarded earlier in this run', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'agentOnboarded', 'Completing the producer onboarding');
  requireFromRun($testInfo, 'agentRecord', 'Listing the new agent in All Agents');
});

When('the Portal Admin opens the agent record tab {string}', async ({}, tab: string) => {
  const r = pageObject<AgentRecordPage>('Agent Record Page');
  if (!r.page.url().includes(readRunState().agentRecord)) await r.open(readRunState().agentRecord);
  await r.tab(tab).click();
});

Then('these documents are listed with their type, a date and their creator:', async ({ page, $testInfo }, table: DataTable) => {
  const r = pageObject<AgentRecordPage>('Agent Record Page');
  const g = scenario.data.agent;
  for (const doc of table.hashes()) {
    const row = r.row(doc.document);
    await expect(row, `Document "${doc.document}" is listed`).toHaveCount(1);
    const cells = row.getByRole('cell');
    await expect(cells.nth(1), `Type of "${doc.document}"`).toHaveText(doc.type);
    await expect(cells.nth(2), `Date of "${doc.document}"`).toHaveText(/^\d{2}\/\d{2}\/\d{4}\s+\d{1,2}:\d{2} [AP]M$/);
    const creator = doc['created by'] === 'the agent' ? `${g.lastName}, ${g.firstName}` : doc['created by'];
    await expect(cells.nth(3), `Creator of "${doc.document}"`).toHaveText(creator);
  }
  await evidence(page, $testInfo, 'agent documents');
});

Then('these emails are listed as sent with a send date:', async ({ page, $testInfo }, table: DataTable) => {
  const r = pageObject<AgentRecordPage>('Agent Record Page');
  for (const { subject } of table.hashes()) {
    const row = r.row(subject);
    await expect(row, `Email "${subject}" is listed`).toHaveCount(1);
    await expect(row.getByRole('cell').nth(1), `Send date of "${subject}"`).toHaveText(/^\d{2}\/\d{2}\/\d{4}$/);
    await expect(row.getByRole('cell').nth(2), `Status of "${subject}"`).toHaveText('Sent');
  }
  await evidence(page, $testInfo, 'agent emails');
});

When('the Portal Admin opens the agent record', async ({ $testInfo }) => {
  await pageObject<AgentRecordPage>('Agent Record Page').open(requireFromRun($testInfo, 'agentRecord', 'Listing the new agent in All Agents'));
});

Then('Date of Birth is shown as MM\\/DD\\/YYYY and Line of Business as plain text', async ({ page, $testInfo }) => {
  const r = pageObject<AgentRecordPage>('Agent Record Page');
  await evidence(page, $testInfo, 'agent details');
  await expect(r.dateOfBirth).toContainText(/\d{2}\/\d{2}\/\d{4}/);
  await expect(r.lineOfBusiness, 'No internal code such as group_sales').not.toContainText('_');
});

When('the Portal Admin opens the agency of the agent', async ({ $testInfo }) => {
  const r = pageObject<AgentRecordPage>('Agent Record Page');
  await r.open(requireFromRun($testInfo, 'agentRecord', 'Listing the new agent in All Agents'));
  await r.agencyLink.click();
  await r.routingNumber.waitFor();
});

Then('only the last 4 digits of the routing and account numbers are shown', async ({ page, $testInfo }) => {
  const r = pageObject<AgentRecordPage>('Agent Record Page');
  const bank = scenario.data.agency;
  await evidence(page, $testInfo, 'agency banking');
  await expect(r.routingNumber).not.toContainText(bank.routingNumber);
  await expect(r.routingNumber).toContainText(bank.routingNumber.slice(-4));
  await expect(r.accountNumber).not.toContainText(bank.accountNumber);
  await expect(r.accountNumber).toContainText(bank.accountNumber.slice(-4));
});

// ---------- Requests to Onboard ----------

When('the Portal Admin opens the {string} list in Producers', async ({}, list: string) => {
  await pageObject<ProducersPage>('Producers Page').openList(list);
});

Then(/^the list shows the columns (.+)$/, async ({ page }, columns: string) => {
  const header = pageObject<ProducersPage>('Producers Page').agentsTable.locator('thead');
  for (const name of columns.match(/"[^"]+"/g)!.map((c) => c.slice(1, -1))) await expect(header).toContainText(name);
  await expect(page.locator('tbody tr').first(), 'The list has at least one request').toBeVisible();
});

Then('the actions of a request are {string}, {string} and {string}', async ({ page, $testInfo }, a: string, b: string, c: string) => {
  await page.locator('[data-cy^="action_"]').first().click();
  await expect(page.getByRole('menuitem')).toHaveText([a, b, c]);
  await evidence(page, $testInfo, 'request actions');
  await page.keyboard.press('Escape');
});

// ---------- Agency logo ----------

Then('the agency logo lists {string}', async ({}, hint: string) => {
  await expect(agency().agencyLogoUpload.locator('xpath=..').getByText(hint, { exact: true })).toBeVisible();
});

When('the agent uploads {string} as the agency logo', async ({}, fileName: string) => {
  const upload = agency().agencyLogoUpload;
  await upload.locator('input[type="file"]').setInputFiles(path.resolve('src/test/resources/test-files', fileName));
});

Then('the agency logo shows {string}', async ({ page, $testInfo }, message: string) => {
  await expect(agency().agencyLogoUpload.getByText(message, { exact: true })).toBeVisible();
  await evidence(page, $testInfo, 'agency logo refused');
});

// ---------- Agreements ----------

When('the agent opens the agreement {string}', async ({}, name: string) => {
  const terms = pageObject<AgentTermsPage>('Agent Terms and Conditions Page');
  await terms.reviewAllDocumentsButton.click();
  await terms.documentsDialog.getByRole('button', { name, exact: true }).click();
});

Then('the agreement shows the agency name and address and no placeholders', async ({ page, $testInfo }) => {
  const dialog = pageObject<AgentTermsPage>('Agent Terms and Conditions Page').documentsDialog;
  await evidence(page, $testInfo, 'agreement');
  await expect(dialog).toContainText(scenario.data.agency.agencyName);
  await expect(dialog).toContainText(scenario.data.agent.address1);
  await expect(dialog, 'No template placeholders such as [AGENCY_NAME]').not.toContainText(/\[[A-Z_ ]+\]/);
});

// ---------- Brand colour ----------

const hueOption = (name: string) => agentInfo().page.getByRole('listbox', { name: 'Hue options' }).getByRole('option', { name, exact: true });

When('the Portal Admin opens the brand colour list', async () => {
  await agentInfo().brandColorButton.click();
});

Then('the list offers every hue from 0 to 345 degrees in steps of 15', async ({ page, $testInfo }) => {
  for (let hue = 0; hue <= 345; hue += 15) await expect(hueOption(`Hue ${hue} degrees`)).toHaveCount(1);
  await evidence(page, $testInfo, 'brand colour list');
});

When('the Portal Admin picks {string} as the brand colour', async ({}, hue: string) => {
  await hueOption(hue).click();
});

Then('{string} is the selected brand colour', async ({}, hue: string) => {
  await agentInfo().brandColorButton.click();
  await expect(hueOption(hue)).toHaveAttribute('aria-selected', 'true');
});

// Agent Set-Up: the Portal Admin fills Steps 1 to 4 for a second agent
const second = () => scenario.data.secondAgent;

async function seeSecondAgent(status: string, withAgency: boolean) {
  const g = second();
  await producers().open();
  await producers().searchAgent(g.lastName, g.npn);
  const row = producers().agentRow(`${g.lastName}, ${g.firstName}`, g.npn);
  await expect(row, 'Second agent row').toHaveCount(1, { timeout: 30000 });
  await expect(row).toContainText(new RegExp(status, 'i'));
  if (withAgency) await expect(row).toContainText(g.agency.agencyName);
}

When('the Portal Admin enters the second agent from the test data and clicks Next', async ({ page, $testInfo }) => {
  onlyOncePerRun($testInfo, 'secondAgentCreatedAt', 'Adding the second agent');
  const a = agentInfo();
  await a.fillNewAgent(second(), file('logo'));
  await expect(a.agentLogoUpload).toContainText('Upload complete', { timeout: 60000 });
  saveRunState({ secondAgentEmail: second().email, secondAgentCreatedAt: new Date().toISOString() });
  await a.nextButton.click();
  await expect(page).toHaveURL(/\/agentflow\/license\/[0-9a-f-]{36}$/, { timeout: 60000 });
  saveRunState({ secondAgentUid: page.url().split('/').pop() });
});

Then('Agent Set-Up opens on step {string} for the second agent', async ({ page, $testInfo }, step: string) => {
  await expect(page).toHaveURL(new RegExp(`/agentflow/${STEP_PATH[step]}${readRunState().secondAgentUid}$`), { timeout: 60000 });
  await evidence(page, $testInfo, `second agent step ${step}`);
});

When('the Portal Admin adds the licence and E&O coverage of the second agent', async ({ page, $testInfo }) => {
  const l = license();
  await l.addLicensesButton.click();
  await l.fillLicenseDialog(second().license);
  await l.licenseDialog.getByText('License Number', { exact: true }).click();
  await l.dialogSaveButton.click();
  await expect(l.licenseDialog).toBeHidden();
  await expect(l.licenseRows.filter({ hasText: second().license.number })).toHaveCount(1);
  await l.fillEo(second().eo, file('evidenceOfCoverage'));
  await expect(l.eoDocumentsUpload).toContainText('Upload complete', { timeout: 60000 });
  await evidence(page, $testInfo, 'second agent licence and E&O');
});

When('the Portal Admin clicks Next', async () => {
  await license().nextButton.click();
});

When('the Portal Admin completes Agency Information of the second agent', async ({ page, $testInfo }) => {
  const a = agency();
  await a.fillAgency(second().agency, file('logo'), file('w9'));
  await expect(a.w9Upload).toContainText('Upload complete', { timeout: 60000 });
  await expect(a.agencyLogoUpload).toContainText('Upload complete', { timeout: 60000 });
  await expect(a.adminFirstNameInput).toHaveValue(second().firstName);
  await evidence(page, $testInfo, 'second agency entered');
});

Then('Background offers {string} and {string}', async ({ page }, first: string, other: string) => {
  await expect(page.getByRole('button', { name: first, exact: true })).toBeEnabled();
  await expect(page.getByRole('button', { name: other, exact: true })).toBeEnabled();
  await expect(background().nextButton).toHaveCount(0);
});

When('the Portal Admin clicks Save and Exit', async ({ page }) => {
  await page.getByRole('button', { name: 'Save and Exit', exact: true }).click();
  await expect(page).not.toHaveURL(/\/background\//, { timeout: 60000 });
  saveRunState({ secondAgentStepsSaved: true });
});

Then('the second agent is listed in All Agents with status {string}', async ({ page, $testInfo }, status: string) => {
  await seeSecondAgent(status, false);
  await evidence(page, $testInfo, 'second agent listed');
});

Given('the second agent created earlier in this run', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'secondAgentUid', 'Adding the second agent');
  requireFromRun($testInfo, 'secondAgentStepsSaved', 'Saving Steps 1 to 4 of the second agent');
});

When('the Portal Admin opens Agent Set-Up step {string} for the second agent', async ({ page }, step: string) => {
  await page.goto(`/agentflow/${STEP_PATH[step]}${readRunState().secondAgentUid}`);
  await expect(page.getByRole('button', { name: 'Save and Send Invitation to Onboard', exact: true })).toBeVisible({ timeout: 60000 });
});

Then('the background answers saved earlier are kept', async ({ page, $testInfo }) => {
  for (let q = 1; q <= 5; q++) await expect(page.locator(`#answer_${q}_no`), `Question ${q} keeps "No"`).toBeChecked();
  await evidence(page, $testInfo, 'second agent background kept');
});

When('the Portal Admin clicks Save and Send Invitation to Onboard', async ({ page, $testInfo }) => {
  onlyOncePerRun($testInfo, 'secondAgentInvitedAt', 'Inviting the second agent');
  saveRunState({ secondAgentInvitedAt: new Date().toISOString() });
  await page.getByRole('button', { name: 'Save and Send Invitation to Onboard', exact: true }).click();
  await expect(page).toHaveURL(/\/agentflow\/invite-onboard-success/, { timeout: 60000 });
});

Then('the second agent receives the email {string}', async ({}, subject: string) => {
  const s = readRunState();
  const mail = await waitForMessage(s.secondAgentEmail, subject, new Date(s.secondAgentInvitedAt));
  expect(mail.links.some((l) => l.includes(`/${second().websiteSuffix}/onboarding-invitation?`)), 'Invitation link uses the website suffix of the second agent').toBeTruthy();
});

Given('the second agent invited earlier in this run', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'secondAgentInvitedAt', 'Inviting the second agent');
});

Then('the second agent finds the details entered by the Portal Admin in Steps 1 to 4', async ({ page, $testInfo }) => {
  const g = second();
  const uid = readRunState().secondAgentUid;
  await pageObject<WelcomeModal>('Welcome Modal').closeWhenItAppears();
  await expect(page).toHaveURL(new RegExp(`/agentflow/${uid}$`), { timeout: 60000 });
  await expect(agentInfo().npnInput).toHaveValue(g.npn);
  await expect(agentInfo().lastNameInput).toHaveValue(g.lastName);
  await agentInfo().nextButton.click();
  await expect(page).toHaveURL(new RegExp(`/agentflow/license/${uid}$`), { timeout: 60000 });
  await expect(license().licenseRows.filter({ hasText: g.license.number })).toHaveCount(1);
  await expect(license().eoPolicyNumberInput).toHaveValue(g.eo.policyNumber);
  await license().nextButton.click();
  await expect(page).toHaveURL(new RegExp(`/agentflow/agency-information/${uid}$`), { timeout: 60000 });
  await expect(agency().agencyNameInput).toHaveValue(g.agency.agencyName);
  await expect(page.getByRole('row', { name: 'w9-form' }), 'W9 uploaded by the Portal Admin').toBeVisible();
  await agency().nextButton.click();
  await expect(page).toHaveURL(new RegExp(`/agentflow/background/${uid}$`), { timeout: 60000 });
  for (let q = 1; q <= 5; q++) await expect(page.locator(`#answer_${q}_no`), `Question ${q} keeps "No"`).toBeChecked();
  await evidence(page, $testInfo, 'second agent background');
  await background().nextButton.click();
});

Then('the onboarding opens on Terms & Conditions for the second agent', async ({ page, $testInfo }) => {
  await expect(page).toHaveURL(new RegExp(`/agentflow/terms-conditions/${readRunState().secondAgentUid}$`), { timeout: 60000 });
  await expect(terms().reviewAgreementsHeading).toBeVisible();
  await expect(terms().submitButton).toBeDisabled();
  await evidence(page, $testInfo, 'second agent on terms');
});

When('the second agent types the signature name from the test data', async () => {
  const t = terms();
  if (!(await t.signatureNameInput.isVisible())) await t.typeSignatureOption.click();
  await t.enterAndLeave(t.signatureNameInput, second().signatureName);
  await expect(t.submitButton).toBeEnabled();
});

Then('the Portal Admin sees the second agent in All Agents with status {string}', async ({ page, $testInfo }, status: string) => {
  await signIn(page, portalAdmin());
  await seeSecondAgent(status, true);
  await evidence(page, $testInfo, 'second agent active');
});
