import { expect } from '@playwright/test';
import { createBdd, DataTable } from 'playwright-bdd';
import { InviteAgencyPage, InvitedAgenciesPage } from '../../pages/lstrust/agency-pages';
import {
  AgentLandingPage, EnrollAccountPage, EnrollCoveragePage, EnrollDetailsPage, EnrollEmailCodePage, EnrollQuotePage, IndividualEnrollmentsPage,
} from '../../pages/lstrust/consumer-pages';
import { newAccountPassword } from '../../support/lstrust/credentials';
import { waitForMessage, waitForOneTimeCode } from '../../support/lstrust/mailbox';
import { readRunState, saveRunState } from '../../support/lstrust/test-data';
import { evidence, onlyOncePerRun, pageObject, requireFromRun, scenario } from './common.steps';

const { Given, When, Then } = createBdd();

const inviteAgency = () => pageObject<InviteAgencyPage>('Invite Agency Page');
const invitedAgencies = () => pageObject<InvitedAgenciesPage>('Invited Agencies Page');
const quote = () => pageObject<EnrollQuotePage>('Enroll Quote Page');
const coverage = () => pageObject<EnrollCoveragePage>('Enroll Coverage Page');
const account = () => pageObject<EnrollAccountPage>('Enroll Account Page');
const emailCode = () => pageObject<EnrollEmailCodePage>('Enroll Email Code Page');
const details = () => pageObject<EnrollDetailsPage>('Enroll Details Page');
/** A date as Invited Agencies shows it (MM/DD/YYYY). */
const listDate = (d: Date) => d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });

// ---------- Chain prerequisites ----------

Given('the agent of this run has completed onboarding', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'agentSuffix', 'Adding the agent');
  requireFromRun($testInfo, 'agentOnboarded', 'Completing the producer onboarding');
});

// ---------- Agency: Invite Agency ----------

When('the agent opens Invite Agency', async () => {
  await inviteAgency().open();
});

Then('Invite Agency shows these fields with their mandatory markers:', async ({ page, $testInfo }, table: DataTable) => {
  const p = inviteAgency();
  await expect(p.pageDescription).toBeVisible();
  for (const row of table.hashes()) {
    const id = InviteAgencyPage.FIELDS[row.field];
    await expect(p.input(row.field), `"${row.field}" input`).toBeEditable();
    await expect(page.locator(`label[for="${id}"]`), `Label "${row.field}"`).toContainText(row.field);
    if (row.mandatory === 'yes') await expect(p.requiredMarker(id), `"${row.field}" is marked mandatory (*)`).toHaveCount(1);
    else await expect(p.requiredMarker(id), `"${row.field}" is optional (no *)`).toHaveCount(0);
  }
  await expect(p.viewInvitedAgenciesButton).toBeEnabled();
  await evidence(page, $testInfo, 'invite agency page');
});

Then("the page explains the invited agency becomes a downline of the agent's agency", async () => {
  await expect(inviteAgency().downlineNote).toContainText(`The invited agency becomes a downline of ${scenario.data.agency.agencyName}`);
});

Then('Send Invitation is disabled', async () => {
  await expect(inviteAgency().sendInvitationButton).toBeDisabled();
});

When('the agent enters {string} in the agency field {string}', async ({}, value: string, field: string) => {
  const input = inviteAgency().input(field);
  // An empty value is typed and cleared, so the field is marked as touched.
  await input.fill(value || 'x');
  if (!value) await input.fill('');
  await input.press('Tab');
});

Then('the agency field {string} shows the message {string}', async ({ page, $testInfo }, field: string, message: string) => {
  const p = inviteAgency();
  await expect(p.fieldError(InviteAgencyPage.FIELDS[field]), `Message under "${field}"`).toHaveText(message);
  await expect(p.sendInvitationButton, 'Send Invitation stays disabled while the form is invalid').toBeDisabled();
  await evidence(page, $testInfo, `invite agency - ${field}`);
});

When('the agent invites the downline agency from the test data', async ({ page, $testInfo }) => {
  onlyOncePerRun($testInfo, 'agencyInvitedAt', 'Inviting the downline agency');
  const p = inviteAgency();
  const a = scenario.data.downlineAgency;
  await p.fillInvitation(a);
  await expect(p.sendInvitationButton, 'Send Invitation is enabled once the form is valid').toBeEnabled();
  const invitedAt = new Date();
  // Wait for the request that sends the invitation to be answered, so the next step does not leave the page while it
  // is still in flight (leaving cancels it). Only that request carries both the agency NPN and the principal's email;
  // a lookup made while the NPN was typed carries the NPN alone.
  const npn = String(a.agencyNpn);
  const emailUser = a.principal.email.split('@')[0];
  const sent = page.waitForResponse(
    (r) => {
      const body = r.request().postData() ?? '';
      return r.request().method() === 'POST' && body.includes(npn) && body.includes(emailUser);
    },
    { timeout: 60000 },
  );
  await p.sendInvitationButton.click();
  const response = await sent;
  const answer = await response.text().catch(() => '');
  expect(response.ok() && !answer.includes('"errors"'), `The portal refused the invitation: ${answer.slice(0, 300)}`).toBe(true);
  saveRunState({ agencyInvitedAt: invitedAt.toISOString(), invitedAgencyName: a.agencyName, invitedPrincipalEmail: a.principal.email });
});

Then('the agency is listed in Invited Agencies with its principal agent and status {string}', async ({ page, $testInfo }, status: string) => {
  const a = scenario.data.downlineAgency;
  requireFromRun($testInfo, 'agencyInvitedAt', 'Inviting the downline agency');
  const list = invitedAgencies();
  const row = list.agencyRow(a.agencyName);
  await expect(async () => {
    await list.open();
    await expect(row).toHaveCount(1, { timeout: 5000 });
  }, 'Invited agency appears in Invited Agencies').toPass({ timeout: 60000 });
  await expect(row).toContainText(`NPN ${a.agencyNpn}`);
  await expect(row).toContainText(`${a.principal.firstName} ${a.principal.lastName}`);
  await expect(row).toContainText(a.principal.email);
  // The day the invitation was sent, not today: a run can pass midnight between sending and checking.
  await expect(row).toContainText(listDate(new Date(readRunState().agencyInvitedAt)));
  await expect(row).toContainText(status);
  await evidence(page, $testInfo, 'invited agencies');
});

Then('the principal agent of the invited agency receives the onboarding invitation', async ({ $testInfo }) => {
  const s = readRunState();
  requireFromRun($testInfo, 'agencyInvitedAt', 'Inviting the downline agency');
  // The subject is not fixed in the test data: any email to the principal after the invitation, with a portal link, counts.
  const mail = await waitForMessage(s.invitedPrincipalEmail, '', new Date(s.agencyInvitedAt));
  expect(mail.links.some((l) => new URL(l).host === new URL(process.env.LSTRUST_BASE_URL!).host), 'Invitation email links to the portal').toBeTruthy();
});

// ---------- Consumer: the agent's website and enrollment ----------

When("a consumer opens the agent's website", async () => {
  await pageObject<AgentLandingPage>('Agent Landing Page').open(readRunState().agentSuffix);
});

Then('the website offers a quote and a member login', async ({ page, $testInfo }) => {
  const w = pageObject<AgentLandingPage>('Agent Landing Page');
  await expect(w.headline).toBeVisible();
  await expect(w.getQuoteLinks.first()).toBeVisible();
  await expect(w.memberLoginLink).toHaveAttribute('href', `/${readRunState().agentSuffix}/login`);
  await evidence(page, $testInfo, 'agent website');
});

When("the consumer starts an enrollment on the agent's website", async () => {
  await quote().open(readRunState().agentSuffix);
});

Then('the quote asks for the ZIP code, date of birth, gender and who to cover', async ({ page, $testInfo }) => {
  const q = quote();
  await expect(q.heading).toBeVisible();
  await expect(q.zipInput).toBeEditable();
  await expect(q.dateOfBirthInput).toHaveAttribute('placeholder', 'MM/DD/YYYY');
  await expect(q.genderGroup.getByRole('radio')).toHaveText(['Female', 'Male']);
  for (const cover of ['Just me', 'Me and my spouse', 'Me and my children', 'My whole family']) {
    await expect(q.coverGroup.getByRole('radio', { name: new RegExp(`^${cover}`) })).toBeVisible();
  }
  await expect(q.showPlansButton).toBeEnabled();
  await evidence(page, $testInfo, 'quote questions');
});

When('the consumer asks for prices without answering', async () => {
  await quote().showPlansButton.click();
});

Then('every quote question shows a message and the quote stays open', async ({ page, $testInfo }) => {
  const q = quote();
  for (const question of ['zip', 'dob', 'sex', 'tier'] as const) {
    await expect(q.questionError(question), `Message for question "${question}"`).toBeVisible();
  }
  await expect(page).toHaveURL(/\/enroll\/?$/);
  await evidence(page, $testInfo, 'quote validation');
});

When('the consumer gets a quote from the test data', async () => {
  await quote().getQuote(scenario.data.consumer.quote);
});

Then('the plans page shows the quote and the plans with their monthly prices', async ({ page, $testInfo }) => {
  const c = coverage();
  const q = scenario.data.consumer.quote;
  await expect(page).toHaveURL(new RegExp(`/${readRunState().agentSuffix}/enroll/coverage`), { timeout: 60000 });
  await expect(c.quoteValue('For')).toHaveText(q.cover);
  await expect(c.quoteValue('Gender')).toHaveText(q.gender);
  await expect(c.quoteValue('Living in')).toHaveText(q.livingIn);
  const [m, d, y] = q.dateOfBirth.split('/').map(Number);
  const now = new Date();
  const age = now.getFullYear() - y - (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d) ? 1 : 0);
  await expect(c.quoteValue('Age')).toHaveText(String(age));
  await expect(c.bundleHeading).toBeVisible();
  await expect(c.productSection('Add-On')).toBeVisible();
  await expect(c.continueButton).toBeVisible();
  await evidence(page, $testInfo, 'plans and prices');
});

When('the consumer chooses the plan from the test data', async () => {
  await coverage().choosePlan(scenario.data.consumer.plan);
});

Then('the monthly cost lists the plan with its price and the total', async ({ page, $testInfo }) => {
  const c = coverage();
  const plan = scenario.data.consumer.plan;
  await expect(c.chosenPlan(plan)).toContainText(/\$\d+\.\d{2}/);
  await expect(c.costSummary).toContainText(/Total each month\s*\$\d+\.\d{2}/);
  await evidence(page, $testInfo, 'monthly cost');
});

When('the consumer continues to the account step', async () => {
  await coverage().continueButton.click();
});

Then("the account step asks for the consumer's name, email and mobile phone", async ({ page }) => {
  const a = account();
  await expect(page).toHaveURL(/\/enroll\/account/, { timeout: 60000 });
  await expect(a.heading).toBeVisible();
  for (const input of [a.firstNameInput, a.lastNameInput, a.emailInput, a.mobilePhoneInput]) {
    await expect(input).toHaveAttribute('aria-required', 'true');
  }
  await expect(a.middleNameInput).not.toHaveAttribute('aria-required', 'true');
});

When('the consumer enters the account details from the test data and asks for the code', async ({ $testInfo }) => {
  onlyOncePerRun($testInfo, 'consumerCodeRequestedAt', "Creating the consumer's account");
  const c = scenario.data.consumer;
  await account().enterAccount(c);
  const requestedAt = new Date();
  await account().emailMeMyCodeButton.click();
  saveRunState({ consumerEmail: c.email, consumerCodeRequestedAt: requestedAt.toISOString() });
});

Then("the email step shows the consumer's email address and asks for the code and a password", async ({ page, $testInfo }) => {
  const e = emailCode();
  await expect(page).toHaveURL(/\/enroll\/email-code/, { timeout: 60000 });
  await expect(e.heading).toBeVisible();
  await expect(page.getByText(scenario.data.consumer.email, { exact: true })).toBeVisible();
  await expect(e.codeInput).toHaveAttribute('maxlength', '6');
  await expect(e.passwordInput).toHaveAttribute('type', 'password');
  await expect(e.sendNewCodeButton).toBeVisible();
  await evidence(page, $testInfo, 'email code step');
});

When('the consumer enters the code from the email and creates a password', async ({ page }) => {
  const s = readRunState();
  const e = emailCode();
  const code = await waitForOneTimeCode(s.consumerEmail, new Date(s.consumerCodeRequestedAt));
  await e.codeInput.fill(code);
  await e.passwordInput.fill(newAccountPassword());
  await e.continueButton.click();
  await expect(page, 'Correct code and password open Your details').toHaveURL(/\/enroll\/details/, { timeout: 60000 });
  saveRunState({ consumerAccountCreated: true });
});

Then('the details step greets the consumer by first name', async ({ page, $testInfo }) => {
  await expect(details().heading).toContainText(scenario.data.consumer.firstName);
  await evidence(page, $testInfo, 'details step');
});

When('the consumer completes the details from the test data', async () => {
  const d = scenario.data.consumer.details;
  const p = details();
  await p.answer('d-sex', d.sex);
  await p.answer('d-marital', d.maritalStatus);
  await p.answer('d-mec', d.minimumEssentialCoverage);
  await p.answer('d-citizen', d.usCitizen);
  await p.ssnInput.fill(d.ssn);
  await p.enterAddress(d.street, d.city, d.zipCode);
  await p.saveAndContinueButton.click();
});

Then('the enrollment moves on to the next step from the test data', async ({ page, $testInfo }) => {
  const next = scenario.data.consumer.nextStepAfterDetails;
  await expect(page.getByText(new RegExp(`^Step \\d+ of \\d+: ${next}$`)).first(), `Enrollment continues with "${next}"`).toBeVisible({ timeout: 60000 });
  saveRunState({ consumerDetailsSaved: true }, { userStatusChanged: true });
  await evidence(page, $testInfo, `enrollment - ${next}`);
});

Then('the Portal Admin finds the consumer in Individual Enrollments with the agent of this run and status {string}', async ({ page, $testInfo }, status: string) => {
  requireFromRun($testInfo, 'consumerAccountCreated', 'Creating the consumer account');
  const s = readRunState();
  const list = pageObject<IndividualEnrollmentsPage>('Individual Enrollments Page');
  await list.open();
  await list.search(s.consumerEmail);
  const row = list.enrollmentRow(s.consumerEmail);
  await expect(row, 'Consumer row in Individual Enrollments').toHaveCount(1, { timeout: 30000 });
  const c = scenario.data.consumer;
  await expect(row).toContainText(`${c.firstName} ${c.lastName}`);
  await expect(row).toContainText(`Link: /${s.agentSuffix}`);
  await expect(row).toContainText(status);
  await evidence(page, $testInfo, 'consumer in individual enrollments');
});
