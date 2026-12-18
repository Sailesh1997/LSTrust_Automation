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
import { evidence, onlyOncePerRun, pageObject, requireFromRun, scenario, signIn, signInCreatedUser } from './common.steps';

const { Given, When, Then } = createBdd();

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
  await producers().addAgentButton.click();
  await expect(page).toHaveURL(/\/agentflow$/);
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

// The second agent differs from the first only in the value under test. Each attempt gets its own email (and NPN or
// suffix), so a retry tests the same thing again instead of being refused for the email the first attempt used.
const attempt = (retry: number) => (retry ? `r${retry}` : '');
// NPN prefixes in use: 92 this agent, 94 the end-to-end agent, 95 the downline agency. Each attempt of the
// duplicate-suffix check gets its own, so it never clashes with them or with an earlier attempt.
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
  await expect(background().requiredMessages).toHaveCount(n);
  await expect(background().requiredMessages.first()).toHaveText(message);
  await evidence(page, $testInfo, 'background required');
});

When('the agent answers {string} to every background question', async ({}, answer: string) => {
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

Then('the onboarding complete page congratulates the agent', async ({ page, $testInfo }) => {
  const c = pageObject<AgentOnboardingCompletePage>('Agent Onboarding Complete Page');
  await expect(page).toHaveURL(/\/agentflow\/congratulations\//, { timeout: 90000 });
  await expect(c.successTitle).toBeVisible();
  await expect(c.congratulations).toBeVisible();
  await expect(c.confirmationEmailNote).toBeVisible();
  await expect(c.producerPortalButton.first()).toBeVisible();
  await evidence(page, $testInfo, 'onboarding complete');
  saveRunState({ agentOnboarded: true }, { userStatusChanged: true });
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
