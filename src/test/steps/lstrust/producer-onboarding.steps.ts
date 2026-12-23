import { test } from '../../../main/fixtures';
import path from 'path';
import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import {
  AgentAgencyPage, AgentBackgroundPage, AgentInformationPage, AgentInviteSuccessPage, AgentLicensePage, AgentOnboardingCompletePage,
  AgentTermsPage, ProducersPage,
} from '../../pages/lstrust/producer-pages';
import { PortalShell, WelcomeModal } from '../../pages/lstrust/auth-pages';
import { portalAdmin } from '../../support/lstrust/credentials';
import { waitForMessage } from '../../support/lstrust/mailbox';
import { readRunState, saveRunState } from '../../support/lstrust/test-data';
import { clickUntilUrl, evidence, onlyOncePerRun, pageObject, requireFromRun, scenario, signIn, signInCreatedUser } from './common.steps';

const { Given, When, Then } = createBdd(test);

const producers = () => pageObject<ProducersPage>('Producers Page');
const agentInfo = () => pageObject<AgentInformationPage>('Agent Information Page');
const license = () => pageObject<AgentLicensePage>('Agent License and E&O Page');
const agency = () => pageObject<AgentAgencyPage>('Agent Agency Information Page');
const background = () => pageObject<AgentBackgroundPage>('Agent Background Page');
const terms = () => pageObject<AgentTermsPage>('Agent Terms and Conditions Page');
const file = (key: string) => path.resolve(process.cwd(), scenario.data.files[key]);
const STEP_PATH: Record<string, string> = {
  'Agent Information': '', 'License and E&O': 'license/', 'Agency Information': 'agency-information/', Background: 'background/', 'Terms & Conditions': 'terms-conditions/',
};

When('the Portal Admin opens Add Agent', async ({ page }) => {
  await producers().open();
  await clickUntilUrl(page, producers().addAgentButton, /\/agentflow$/);
  await expect(agentInfo().npnInput).toBeVisible();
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

Given('the agent created earlier in this run', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'agentEmail', 'Adding the agent');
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

When('the agent enters the E&O coverage and uploads the evidence of coverage', async ({ page, $testInfo }) => {
  const l = license();
  await l.fillEo(scenario.data.eo, file('evidenceOfCoverage'));
  await expect(l.eoDocumentsUpload).toContainText('Upload complete', { timeout: 60000 });
  await expect(l.coverageYes).toBeChecked();
  await evidence(page, $testInfo, 'E&O entered');
});

When('the agent completes Agency Information from the test data', async ({ page, $testInfo }) => {
  const a = agency();
  await a.fillAgency(scenario.data.agency, file('logo'), file('w9'));
  await expect(a.w9Upload).toContainText('Upload complete', { timeout: 60000 });
  await expect(a.agencyLogoUpload).toContainText('Upload complete', { timeout: 60000 });
  await expect(a.accountNumberInput).not.toHaveValue(scenario.data.agency.accountNumber);
  await evidence(page, $testInfo, 'agency information entered');
});

When(/^the (?:agent|Portal Admin) answers "(Yes|No)" to every background question$/, async ({}, answer: string) => {
  const b = background();
  for (let q = 1; q <= 5; q++) {
    await (answer === 'No' ? b.noAnswer(q) : b.page.locator(`label[for="answer_${q}_yes"]`)).click();
  }
  await expect(b.requiredMessages).toHaveCount(0);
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

When('the agent types the signature name from the test data', async () => {
  const t = terms();
  // The name box only appears once "I will type my e-signature" is chosen.
  if (!(await t.signatureNameInput.isVisible())) await t.typeSignatureOption.click();
  await t.enterAndLeave(t.signatureNameInput, scenario.data.signatureName);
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
