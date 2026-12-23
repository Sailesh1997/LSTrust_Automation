import { test } from '../../../main/fixtures';
import { expect } from '@playwright/test';
import { createBdd, DataTable } from 'playwright-bdd';
import { InviteAgencyPage, InvitedAgenciesPage } from '../../pages/lstrust/agency-pages';
import { AddGroupPage, GroupInviteSuccessPage, GroupListsPage, sellingAgentName } from '../../pages/lstrust/group-pages';
import {
  AgentLandingPage, EnrollAccountPage, EnrollCoveragePage, EnrollConfirmationPage, EnrollDetailsPage, EnrollEmailCodePage, EnrollPayPage, EnrollQuotePage, EnrollReviewPage,
  EnrollSignPage, IndividualEnrollmentsPage, MemberLoginPage,
} from '../../pages/lstrust/consumer-pages';
import { newAccountPassword } from '../../support/lstrust/credentials';
import { waitForMessage, waitForOneTimeCode } from '../../support/lstrust/mailbox';
import { readRunState, saveRunState } from '../../support/lstrust/test-data';
import { evidence, onlyOncePerRun, pageObject, requireFromRun, scenario } from './common.steps';

const { Given, When, Then } = createBdd(test);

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
  // Wait for the invite request to finish before leaving the page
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
  // Use the send date, the run can pass midnight
  await expect(row).toContainText(listDate(new Date(readRunState().agencyInvitedAt)));
  await expect(row).toContainText(status);
  await evidence(page, $testInfo, 'invited agencies');
});

Then('the principal agent of the invited agency receives the onboarding invitation', async ({ $testInfo }) => {
  const s = readRunState();
  requireFromRun($testInfo, 'agencyInvitedAt', 'Inviting the downline agency');
  // Any email to the principal with a portal link counts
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

// ---------- Group created by the agent ----------

const agentGroup = () => ({ ...scenario.data, ...scenario.data.agentGroup });
const addGroup = () => pageObject<AddGroupPage>('Add Group Page');

When('the agent opens Add New Employer Group', async () => {
  await addGroup().open();
});

When('the agent enters valid details for a Hybrid group of their own', async ({ page, $testInfo }) => {
  await addGroup().fillHybridGroup(agentGroup(), readRunState().agentUid);
  await evidence(page, $testInfo, 'agent group details entered');
});

Then('the agency of the agent is filled in', async () => {
  await expect(addGroup().agentSelect).toContainText(sellingAgentName(scenario.data));
  await expect(addGroup().agencyInput).toHaveValue(scenario.data.agency.agencyName);
});

When('the agent sends the group to the Group Admin', async ({ page, $testInfo }) => {
  onlyOncePerRun($testInfo, 'agentGroupId', 'Creating the group of the agent');
  const createdAt = new Date();
  await addGroup().sendToGroupButton.click();
  await expect(page).toHaveURL(/\/groups\/hybrid\/invite-success\/[0-9a-f-]{36}/, { timeout: 60000 });
  saveRunState({ agentGroupId: page.url().split('/').pop(), agentGroupCreatedAt: createdAt.toISOString() });
});

Then("the group success page confirms the agent's group and the invitation to the Group Admin", async ({ page, $testInfo }) => {
  const s = pageObject<GroupInviteSuccessPage>('Group Invite Success Page');
  const g = agentGroup();
  await expect(s.successTitle).toBeVisible();
  await expect(s.addedMessage).toContainText(g.groupName);
  await expect(s.emailSentMessage).toContainText(`${g.groupAdmin.firstName} ${g.groupAdmin.lastName}`);
  await evidence(page, $testInfo, 'agent group created');
});

Then('the agent sees the group in their groups with status {string}', async ({ page, $testInfo }, status: string) => {
  const lists = pageObject<GroupListsPage>('Group Lists Page');
  const g = agentGroup();
  await lists.open('Group Accounts');
  await lists.searchAccount(g.groupName);
  const row = lists.row(g.groupName);
  await expect(row, 'Group of the agent').toHaveCount(1, { timeout: 30000 });
  await expect(row).toContainText(`${g.groupAdmin.lastName}, ${g.groupAdmin.firstName}`);
  await expect(row).toContainText(sellingAgentName(scenario.data));
  await expect(row).toContainText(new RegExp(status, 'i'));
  await evidence(page, $testInfo, 'agent group listed');
});

Then("the Group Admin of the agent's group receives the email {string}", async ({}, subject: string) => {
  const mail = await waitForMessage(agentGroup().groupAdmin.email, subject, new Date(readRunState().agentGroupCreatedAt));
  expect(mail.links.some((l) => /\/account-invitation\?/.test(l)), 'Invitation email has the activation link').toBeTruthy();
});

// ---------- Consumer: review, sign and pay ----------

const review = () => pageObject<EnrollReviewPage>('Enroll Review Page');
const sign = () => pageObject<EnrollSignPage>('Enroll Sign Page');
const pay = () => pageObject<EnrollPayPage>('Enroll Pay Page');

Given('the consumer of this run has saved their details', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'consumerDetailsSaved', 'Saving the consumer details');
});

When("the consumer signs in on the agent's website and opens the review", async () => {
  const s = readRunState();
  await pageObject<MemberLoginPage>('Member Login Page').signIn(s.agentSuffix, s.consumerEmail, newAccountPassword());
  await review().open(s.agentSuffix);
});

Then('the review lists the plan, the consumer as covered, their details and the coverage start date', async ({ page, $testInfo }) => {
  const r = review();
  const c = scenario.data.consumer;
  await expect(r.plans).toContainText(c.plan);
  await expect(r.coveredPeople).toContainText(`${c.firstName} ${c.lastName}`);
  await expect(r.detail('Name')).toHaveText(`${c.firstName} ${c.lastName}`);
  await expect(r.detail('Date of birth')).toHaveText(c.quote.dateOfBirth);
  await expect(r.detail('Email')).toHaveText(readRunState().consumerEmail);
  await expect(r.detail('Social Security Number')).toHaveText(`XXX-XX-${c.details.ssn.slice(-4)}`);
  await expect(r.coverageStart).toHaveText(/^Coverage starts \w+ \d{1,2}, \d{4}\.$/);
  await expect(r.changeButtons).toHaveCount(3);
  await evidence(page, $testInfo, 'enrollment review');
});

When('the consumer confirms the review', async ({ page }) => {
  await review().continueButton.click();
  await expect(page).toHaveURL(/\/enroll\/sign$/, { timeout: 60000 });
});

Then('the {int} agreements are offered with {string} and the signature asks for the consumer\'s full name', async ({ page, $testInfo }, count: number, button: string) => {
  const s = sign();
  const c = scenario.data.consumer;
  await expect(s.heading).toBeVisible();
  await expect(s.agreementButtons).toHaveCount(count);
  await expect(s.agreementButtons.first()).toHaveText(button);
  await expect(s.signatureInput).toHaveAccessibleName(`Type your full name exactly like this: ${c.firstName} ${c.lastName}`);
  await evidence(page, $testInfo, 'read and sign');
});

When('the consumer reads and accepts every agreement and types their full name', async () => {
  const s = sign();
  const c = scenario.data.consumer;
  for (let i = await s.agreementButtons.count(); i > 0; i--) {
    await s.agreementButtons.first().click();
    await s.acceptButton.click();
    await expect(s.dialog).toBeHidden();
  }
  await s.signatureInput.fill(`${c.firstName} ${c.lastName}`);
  await expect(s.signButton).toBeEnabled();
});

When('the consumer signs and continues to payment', async ({ page }) => {
  await sign().signButton.click();
  await expect(page).toHaveURL(/\/enroll\/pay$/, { timeout: 60000 });
});

Then('the payment shows the amount due today and Pay stays disabled until a card is saved', async ({ page, $testInfo }) => {
  const p = pay();
  await expect(p.heading).toBeVisible();
  await expect(p.dueToday).toHaveText(/^\$\d+\.\d{2}$/);
  await expect(p.payButton).toHaveText(`Pay ${await p.dueToday.innerText()} to L&S Trust`);
  await expect(p.payButton).toBeDisabled();
  await evidence(page, $testInfo, 'payment step');
});

When('the consumer saves the test card', async () => {
  const p = pay();
  const card = scenario.data.consumer.card;
  await p.cardNumberInput.fill(card.number);
  await p.cardExpiryInput.fill(card.expiry);
  await p.cardCvcInput.fill(card.cvc);
  await p.saveCardButton.click();
  await expect(p.payButton).toBeEnabled({ timeout: 60000 });
});

When('the consumer pays the amount due', async ({ $testInfo }) => {
  onlyOncePerRun($testInfo, 'consumerPaidAt', 'Paying the enrollment');
  saveRunState({ consumerPaidAt: new Date().toISOString() });
  await pay().payButton.click();
});

Then('the payment is confirmed for the card ending {int}', async ({ page, $testInfo }, last4: number) => {
  const p = pay();
  await expect(p.successDialog).toBeVisible({ timeout: 90000 });
  await expect(p.successDialog).toContainText(new RegExp(`\\$[\\d.]+ was charged to Visa ending ${last4}`));
  await evidence(page, $testInfo, 'payment successful');
});

When('the consumer finishes the enrollment', async ({ page }) => {
  await pay().finishButton.click();
  await expect(page).toHaveURL(/\/enroll\/enrolled$/, { timeout: 60000 });
});

const confirmation = () => pageObject<EnrollConfirmationPage>('Enroll Confirmation Page');
// Coverage start as the confirmation shows it, e.g. "February 1, 2027"
let coverageStart = '';

Then('the confirmation shows the application signed, the payment made and the coverage start date', async ({ page, $testInfo }) => {
  const p = confirmation();
  const c = scenario.data.consumer;
  await expect(p.heading).toHaveText(`You are enrolled, ${c.firstName}.`);
  await expect(p.summary).toContainText(readRunState().consumerEmail);
  coverageStart = (await p.summary.innerText()).match(/coverage starts (\w+ \d{1,2}, \d{4})/)?.[1] ?? '';
  expect(coverageStart, 'Coverage start date in the confirmation').not.toBe('');
  await expect(p.trackerItem('Application signed')).toContainText(`Signed by ${c.firstName} ${c.lastName}`);
  await expect(p.trackerItem('Application signed')).toContainText('Done');
  await expect(p.trackerItem('L&S Trust payment')).toContainText(`paid by Visa ending ${c.card.number.slice(-4)}`);
  await expect(p.trackerItem('L&S Trust payment')).toContainText('Paid');
  await expect(p.trackerItem('Coverage begins')).toContainText(coverageStart);
  saveRunState({ consumerEnrolled: true }, { userStatusChanged: true });
  await evidence(page, $testInfo, 'consumer enrolled');
});

Then('the ID card shows the consumer, a member ID and the coverage start date', async ({ page, $testInfo }) => {
  const card = confirmation().idCard;
  const c = scenario.data.consumer;
  await expect(card).toContainText(`${c.firstName} ${c.lastName}`);
  await expect(card.getByText(/^LS-\d+-\d+$/).first(), 'Member ID').toBeVisible();
  await expect(card).toContainText(coverageStart);
  await evidence(page, $testInfo, 'id card');
});

When('the consumer signs out of the enrollment', async ({ page }) => {
  await page.getByRole('button', { name: 'Sign out' }).click();
});
