import { test } from '../../../main/fixtures';
import { expect } from '@playwright/test';
import { createBdd, DataTable } from 'playwright-bdd';
import {
  AddGroupPage, GroupAccountPage, GroupInviteSuccessPage, GroupListsPage, HybridCompanyDetailsPage, HybridEnrollmentDatesPage, HybridMemberCensusPage, sellingAgentName,
} from '../../pages/lstrust/group-pages';
import { PortalShell, WelcomeModal } from '../../pages/lstrust/auth-pages';
import { ProducersPage } from '../../pages/lstrust/producer-pages';
import { portalAdmin } from '../../support/lstrust/credentials';
import { waitForMessage } from '../../support/lstrust/mailbox';
import { CENSUS_COLUMNS, readSpreadsheet, writeCensusFile, writeSpreadsheet, CensusMember } from '../../support/lstrust/census-file';
import { readRunState, resolveString, runId, saveRunState } from '../../support/lstrust/test-data';
import { evidence, onlyOncePerRun, pageObject, requireFromRun, scenario, signIn, signInCreatedUser } from './common.steps';

const { Given, When, Then } = createBdd(test);

const addGroup = () => pageObject<AddGroupPage>('Add Group Page');
const companyDetails = () => pageObject<HybridCompanyDetailsPage>('Hybrid Company Details Page');
const enrollmentDates = () => pageObject<HybridEnrollmentDatesPage>('Hybrid Enrollment Dates Page');
const census = () => pageObject<HybridMemberCensusPage>('Hybrid Member Census Page');
const fieldId = (field: string) => {
  const id = AddGroupPage.FIELDS[field];
  if (!id) throw new Error(`Unknown group field "${field}"`);
  return id;
};
const STEP_PATH: Record<string, string> = { 'Company Details': 'company-details', 'Enrollment Dates': 'enrollment-dates', 'Member Census': 'employee-census' };

// Values one step of a scenario keeps for a later step of the same scenario.
const kept: { typedDate?: string; template?: string; members?: string[]; deletedMember?: string; agentName?: string } = {};

When('the Portal Admin opens Add New Employer Group', async () => {
  await addGroup().open();
});

Then('the Add New Employer Group page is displayed', async ({ page, $testInfo }) => {
  const p = addGroup();
  await expect(page).toHaveURL(/\/groups\/add-account/);
  await expect(p.pageTitle).toBeVisible();
  await expect(p.pageDescription).toBeVisible();
  await expect(p.traditionalCategory).toBeVisible();
  await expect(p.hybridCategory).toBeVisible();
  await expect(page.getByText('Group Category', { exact: true })).toBeVisible();
  await expect(p.sendToGroupButton).toBeVisible();
  await evidence(page, $testInfo, 'add new employer group');
});

When('the Portal Admin selects the {string} group category', async ({}, category: string) => {
  const p = addGroup();
  const radio = category === 'Hybrid' ? p.hybridCategory : p.traditionalCategory;
  await radio.check({ force: true });
  await expect(radio).toBeChecked();
});

Then('the Products & Carriers section is shown', async ({ page, $testInfo }) => {
  await expect(addGroup().productsCarriersSection).toBeVisible();
  await evidence(page, $testInfo, 'products and carriers for traditional');
});

Then('the Products & Carriers section is not shown', async ({ page, $testInfo }) => {
  await expect(addGroup().productsCarriersSection).toBeHidden();
  await evidence(page, $testInfo, 'no products and carriers for hybrid');
});

Given('the Portal Admin notes an agent with status {string} in All Agents', async ({}, status: string) => {
  const p = pageObject<ProducersPage>('Producers Page');
  await p.openWithStatus(status);
  await expect(p.agentsTable.locator('tbody tr').first(), `All Agents lists an agent with status "${status}"`).toContainText(new RegExp(status, 'i'));
  kept.agentName = (await p.firstAgentName.innerText()).replace(/\s+/g, ' ').trim();
});

When('the Portal Admin searches the Agent field for that agent', async ({ page }) => {
  await addGroup().agentSelect.click();
  await page.keyboard.type(kept.agentName!, { delay: 20 });
});

Then('that agent is not offered', async ({ page, $testInfo }) => {
  await expect(page.getByText(/no options/i), `No agent is offered for "${kept.agentName}"`).toBeVisible();
  await expect(page.getByTestId(/^dropdownValue_/).filter({ hasText: kept.agentName! })).toHaveCount(0);
  await evidence(page, $testInfo, 'agent not offered');
});

When('the Portal Admin searches the {string} list for the group of this run', async ({}, list: string) => {
  const g = pageObject<GroupListsPage>('Group Lists Page');
  await g.open(list);
  await g.searchAccount(readRunState().groupName);
});

Then('the group is listed with its Group Admin, agent, effective date and status {string}', async ({ page, $testInfo }, status: string) => {
  const d = scenario.data;
  const s = readRunState();
  const row = pageObject<GroupListsPage>('Group Lists Page').row(s.groupName);
  await expect(row, `"${s.groupName}" is listed once`).toHaveCount(1, { timeout: 30000 });
  await expect(row).toContainText(`${d.groupAdmin.lastName}, ${d.groupAdmin.firstName}`);
  await expect(row).toContainText(sellingAgentName(d));
  await expect(row).toContainText(s.effectiveDate ?? d.effectiveDate);
  await expect(row).toContainText(new RegExp(status, 'i'));
  await evidence(page, $testInfo, 'group in list');
});

Then('these group fields are displayed with their mandatory markers:', async ({ page, $testInfo }, table: DataTable) => {
  const p = addGroup();
  for (const row of table.hashes()) {
    const id = fieldId(row.field);
    const label = page.locator(`label[for="${id}"]`);
    await expect(label, `Label "${row.field}"`).toBeVisible();
    await expect(label, `Label text "${row.field}"`).toContainText(row.field);
    const marker = p.requiredMarker(id);
    if (row.mandatory === 'yes') await expect(marker, `"${row.field}" is marked mandatory (*)`).toHaveCount(1);
    else await expect(marker, `"${row.field}" is optional (no *)`).toHaveCount(0);
    if (!['Agent', 'State', 'Agency'].includes(row.field)) {
      await expect(p.inputFor(row.field), `"${row.field}" input`).toBeEditable();
    }
  }
  await expect(p.agentSelect).toBeVisible();
  await expect(p.stateSelect).toBeVisible();
  await evidence(page, $testInfo, 'hybrid group form');
});

Then('the {string} and {string} sections are displayed', async ({}, first: string, second: string) => {
  const p = addGroup();
  await expect(p.groupInformationSection).toContainText(first);
  await expect(p.groupAdminInfoSection).toContainText(second);
});

Then('the Products & Carriers section is not offered for a Hybrid group', async () => {
  await expect(addGroup().productsCarriersSection).toHaveCount(0);
});

Then('the {string} and {string} buttons are enabled', async ({ page }, first: string, second: string) => {
  await expect(page.getByRole('button', { name: first, exact: true })).toBeEnabled();
  await expect(page.getByRole('button', { name: second, exact: true })).toBeEnabled();
});

When('the Portal Admin sends the group without entering any details', async () => {
  await addGroup().sendToGroupButton.click();
});

Then('{string} is shown for these group fields:', async ({ page, $testInfo }, message: string, table: DataTable) => {
  const p = addGroup();
  for (const row of table.hashes()) {
    await expect(p.fieldError(fieldId(row.field)), `Message under "${row.field}"`).toHaveText(message);
  }
  await evidence(page, $testInfo, 'required fields');
});

Then('the Add New Employer Group page is still displayed', async ({ page }) => {
  await expect(page, 'The group must not be created').toHaveURL(/\/groups\/add-account/);
  await expect(addGroup().sendToGroupButton).toBeVisible();
});

When('the Portal Admin enters {string} in the group field {string} and sends the group', async ({}, raw: string, field: string) => {
  const p = addGroup();
  const value = resolveString(raw);
  if (field === 'Requested Effective Date') await p.enterDate(p.effectiveDateInput, value);
  else await p.enterAndLeave(p.inputFor(field), value);
  await p.sendToGroupButton.click();
});

Then('the group field {string} shows the message {string}', async ({ page, $testInfo }, field: string, message: string) => {
  await expect(addGroup().fieldError(fieldId(field)), `Message under "${field}"`).toHaveText(message);
  await evidence(page, $testInfo, `${field} message`);
});

Then('a validation message is shown for the group field {string}', async ({ page, $testInfo }, field: string) => {
  await expect(addGroup().fieldError(fieldId(field)), `"${field}" must show a validation message`).toBeVisible();
  await evidence(page, $testInfo, `${field} validation`);
});

When('the Portal Admin enters the email of an existing portal user as the Group Admin Email', async () => {
  const p = addGroup();
  await p.enterAndLeave(p.groupAdminEmailInput, scenario.data.existingUserEmail);
});

When('the Portal Admin types the first of next month without separators in {string}', async ({}, field: string) => {
  const p = addGroup();
  const input = p.inputFor(field);
  kept.typedDate = resolveString('{FIRST_OF_MONTH+1}');
  await input.click();
  await input.pressSequentially(kept.typedDate.replace(/\D/g, ''));
  await input.press('Tab');
});

Then('the effective date is shown as MM\\/DD\\/YYYY', async ({ page, $testInfo }) => {
  await expect(addGroup().effectiveDateInput).toHaveValue(kept.typedDate!);
  await expect(addGroup().effectiveDateInput).toHaveValue(/^\d{2}\/\d{2}\/\d{4}$/);
  await evidence(page, $testInfo, 'effective date formatted');
});

When('the Portal Admin picks the agent from the test data', async () => {
  const p = addGroup();
  await p.chooseOption(p.agentSelect, sellingAgentName(scenario.data));
});

Then('no message is shown under the Agent', async ({ page, $testInfo }) => {
  await expect(addGroup().fieldError('agent')).toHaveCount(0);
  await evidence(page, $testInfo, 'agent picked');
});

When('the Portal Admin enters valid Hybrid group details', async ({ page, $testInfo }) => {
  // In e2e the agent of this run is picked by id
  await addGroup().fillHybridGroup(scenario.data, readRunState().agentUid);
  await evidence(page, $testInfo, 'hybrid group details entered');
});

Then('the agency of the selected agent is filled in', async () => {
  const p = addGroup();
  await expect(p.agentSelect).toContainText(sellingAgentName(scenario.data));
  await expect(p.agencyInput, 'Agency is filled from the agent').not.toHaveValue('');
});

Then('the entered group details are kept in the form', async () => {
  const p = addGroup();
  const d = scenario.data;
  await expect(p.effectiveDateInput).toHaveValue(d.effectiveDate);
  await expect(p.groupNameInput).toHaveValue(d.groupName);
  await expect(p.eligibleMemberCountInput).toHaveValue(d.eligibleMemberCount);
  await expect(p.address1Input).toHaveValue(d.address1);
  await expect(p.cityInput).toHaveValue(d.city);
  await expect(p.stateSelect).toContainText(d.state);
  await expect(p.zipCodeInput).toHaveValue(d.zipCode);
  await expect(p.groupAdminFirstNameInput).toHaveValue(d.groupAdmin.firstName);
  await expect(p.groupAdminLastNameInput).toHaveValue(d.groupAdmin.lastName);
  await expect(p.groupAdminEmailInput).toHaveValue(d.groupAdmin.email);
  await expect(p.groupAdminPhoneInput).toHaveValue(/\(912\) 555-2390/);
  for (const field of Object.values(AddGroupPage.FIELDS)) await expect(p.fieldError(field)).toHaveCount(0);
});

When('the Portal Admin sends the group to the Group Admin', async ({ page, $testInfo }) => {
  onlyOncePerRun($testInfo, 'groupId', 'Creating the Hybrid group');
  const createdAt = new Date();
  await addGroup().sendToGroupButton.click();
  await expect(page, 'Send to Group opens the success page').toHaveURL(/\/groups\/hybrid\/invite-success\/[0-9a-f-]{36}/, { timeout: 60000 });
  const groupId = page.url().split('/').pop();
  const d = scenario.data;
  saveRunState({ groupId, gaEmail: d.groupAdmin.email, groupName: d.groupName, groupCreatedAt: createdAt.toISOString(), effectiveDate: d.effectiveDate });
});

Then('the group success page confirms the new group and the invitation to the Group Admin', async ({ page, $testInfo }) => {
  const s = pageObject<GroupInviteSuccessPage>('Group Invite Success Page');
  const d = scenario.data;
  await expect(s.successTitle).toBeVisible();
  await expect(s.addedMessage).toContainText(d.groupName);
  await expect(s.emailSentMessage).toContainText(`${d.groupAdmin.firstName} ${d.groupAdmin.lastName}`);
  await expect(s.statusHint).toBeVisible();
  await expect(s.addAnotherGroupLink).toBeVisible();
  await expect(s.homeLink).toBeVisible();
  await evidence(page, $testInfo, 'group created');
});

Then('the new group is shown with status {string}, its effective date and its agent', async ({ page, $testInfo }, status: string) => {
  const g = pageObject<GroupAccountPage>('Group Account Page');
  const d = scenario.data;
  await g.open(readRunState().groupId);
  await expect(g.accountName).toHaveText(d.groupName);
  await expect(g.accountStatus).toHaveText(new RegExp(`^${status}$`, 'i'));
  const [m, day, y] = d.effectiveDate.split(/[-/]/).map(Number);
  const longDate = new Date(y, m - 1, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  await expect(g.effectiveDate).toHaveText(new RegExp(`^Effective\\s*${longDate}$`));
  await expect(g.agent).toHaveText(new RegExp(`^Agent\\s*${sellingAgentName(d)}$`));
  await expect(g.businessAddress).toContainText(`${d.address1}, ${d.city}, ${d.stateCode} ${d.zipCode}`);
  await expect(g.groupAdminName).toHaveText(`${d.groupAdmin.firstName} ${d.groupAdmin.lastName}`);
  await evidence(page, $testInfo, 'group account page');
});

Then('the Group Admin receives the email {string}', async ({ $testInfo }, subject: string) => {
  if (!/set up your group account/i.test(subject)) requireFromRun($testInfo, 'setupCompletedAt', 'Completing the Hybrid set-up');
  const s = readRunState();
  const after = new Date(s.setupCompletedAt && !/set up your group account/i.test(subject) ? s.setupCompletedAt : s.groupCreatedAt);
  const mail = await waitForMessage(s.gaEmail, subject, after);
  if (/set up your group account/i.test(subject)) {
    expect(mail.links.some((l) => /\/account-invitation\?/.test(l)), 'Invitation email has the activation link').toBeTruthy();
  }
});

Then('every test member receives the email {string}', async ({ $testInfo }, subject: string) => {
  requireFromRun($testInfo, 'setupCompletedAt', 'Completing the Hybrid set-up');
  const s = readRunState();
  const links: string[] = [];
  for (const m of scenario.data.members as CensusMember[]) {
    const mail = await waitForMessage(m.email!, subject, new Date(s.setupCompletedAt));
    links.push(...mail.links);
  }
  saveRunState({ memberInviteLinks: links });
});

Then('the agent of the group receives the email {string}', async ({ $testInfo }, subject: string) => {
  const setupCompletedAt = requireFromRun($testInfo, 'setupCompletedAt', 'Completing the Hybrid set-up');
  await waitForMessage(requireFromRun($testInfo, 'agentEmail', 'The agent of this run'), subject, new Date(setupCompletedAt));
});

Given('the Hybrid group created earlier in this run', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'groupId', 'Creating the Hybrid group');
});

Given('the Group Admin of the group created earlier in this run is signed in', async ({ page, $testInfo }) => {
  requireFromRun($testInfo, 'groupId', 'Creating the Hybrid group');
  requireFromRun($testInfo, 'gaActivated', 'The Group Admin activation');
  await signInCreatedUser(page, readRunState().gaEmail);
  await expect(pageObject<PortalShell>('Portal Shell').userRole).toHaveText('Group Admin');
});

When('the Group Admin opens set-up step {string}', async ({}, step: string) => {
  const id = readRunState().groupId;
  if (step === 'Company Details') await companyDetails().open(id);
  else if (step === 'Enrollment Dates') await enrollmentDates().open(id);
  else await census().open(id);
  await pageObject<WelcomeModal>('Welcome Modal').dismissIfShown();
});

Then('the Hybrid set-up opens on step {string}', async ({ page, $testInfo }, step: string) => {
  await expect(page).toHaveURL(new RegExp(`/groups/hybrid/${STEP_PATH[step]}/${readRunState().groupId}`), { timeout: 60000 });
  const tab = { 'Company Details': companyDetails().companyDetailsTab, 'Enrollment Dates': companyDetails().enrollmentDatesTab, 'Member Census': companyDetails().memberCensusTab }[step]!;
  await expect(tab).toContainText(step);
  await evidence(page, $testInfo, `set-up ${step}`);
});

const OLD_SETUP_PATH: Record<string, string> = {
  'Policyholder Signature': 'policy-holder-signature', 'Account Details': 'account-details', 'Enrollment Details': 'enrollment-details',
  'Eligibility Classes': 'eligibility-classes', 'Coverage Selection': 'coverage-selection',
};

When('the Group Admin opens the old {string} set-up link of the group', async ({ page }, oldPage: string) => {
  await page.goto(`/groups/${OLD_SETUP_PATH[oldPage]}/${readRunState().groupId}`);
});

Then('no Traditional set-up page is shown', async ({ page, $testInfo }) => {
  await expect(page).toHaveURL(/\/groups\/hybrid\//, { timeout: 60000 });
  await expect(page.getByText(/^(Eligibility Classes|Plan Selection)$/)).toHaveCount(0);
  await evidence(page, $testInfo, 'no traditional page');
});

Then('the set-up stepper shows {string}, {string} and {string}', async ({}, a: string, b: string, c: string) => {
  const p = companyDetails();
  await expect(p.companyDetailsTab).toContainText(a);
  await expect(p.enrollmentDatesTab).toContainText(b);
  await expect(p.memberCensusTab).toContainText(c);
});

Then('Company Details shows the group data entered by the Portal Admin', async ({ page, $testInfo }) => {
  const p = companyDetails();
  const d = scenario.data;
  await expect(p.groupNameInput).toHaveValue(d.groupName);
  await expect(p.eligibleMemberCountInput).toHaveValue(d.eligibleMemberCount);
  await expect(p.address1Input).toHaveValue(d.address1);
  await expect(p.cityInput).toHaveValue(d.city);
  await expect(p.zipCodeInput).toHaveValue(d.zipCode);
  await expect(p.effectiveDateInput).toHaveValue(d.effectiveDate);
  await expect(p.agentSelect).toContainText(sellingAgentName(d));
  await expect(p.groupAdminEmailInput).toHaveValue(d.groupAdmin.email);
  await evidence(page, $testInfo, 'company details prefilled');
});

Then('the Agency and Group Admin Email cannot be changed by the Group Admin', async () => {
  const p = companyDetails();
  await expect(p.agencyInput).toBeDisabled();
  await expect(p.groupAdminEmailInput).toBeDisabled();
});

When('the Group Admin clicks Next on Company Details without a mailing address', async () => {
  await companyDetails().nextButton.click();
});

When('the Group Admin ticks Same as Business Address', async () => {
  await companyDetails().sameAsBusinessAddress.check({ force: true });
});

Then('the mailing address is copied from the business address and locked', async () => {
  const p = companyDetails();
  const d = scenario.data;
  await expect(p.sameAsBusinessAddress).toBeChecked();
  await expect(p.mailAddress1Input).toHaveValue(d.address1);
  await expect(p.mailCityInput).toHaveValue(d.city);
  await expect(p.mailZipCodeInput).toHaveValue(d.zipCode);
  await expect(p.mailCityInput).toBeDisabled();
});

When('the Group Admin selects {string} as Type of Organization and clicks Next', async ({}, type: string) => {
  const p = companyDetails();
  await p.chooseOption(p.organizationTypeSelect, type);
  await p.nextButton.click();
});

Then('the company field {string} shows the message {string}', async ({ page, $testInfo }, field: string, message: string) => {
  const id = {
    'Other (Explain)': 'otherOrg', 'Type of Organization': 'organizationType', 'Tax Identification Number (TIN)': 'taxIdentificationNumberMasked',
    'Eligible Member Count': 'groupSize',
  }[field];
  await expect(companyDetails().fieldError(id!)).toHaveText(message);
  await evidence(page, $testInfo, `${field} message`);
});

When('the Group Admin completes Company Details with a valid organisation type and EIN', async ({ page, $testInfo }) => {
  const p = companyDetails();
  const cd = scenario.data.companyDetails;
  await p.chooseOption(p.organizationTypeSelect, cd.organizationType);
  await p.einRadio.check({ force: true });
  await p.enterAndLeave(p.tinInput, cd.tin);
  await expect(p.tinInput, 'TIN is masked except the last 4 digits').toHaveValue(new RegExp(`${cd.tin.slice(-4)}$`));
  await evidence(page, $testInfo, 'company details completed');
  await p.nextButton.click();
  saveRunState({ companyDetailsSaved: true });
});

When('the Group Admin clears Eligible Member Count and clicks Next', async () => {
  const p = companyDetails();
  await p.eligibleMemberCountInput.fill('');
  await p.nextButton.click();
});

Then('Company Details stays open', async ({ page }) => {
  await expect(page, 'Company Details must not be saved').toHaveURL(/\/company-details\//);
  await expect(companyDetails().nextButton).toBeVisible();
});

When('the Group Admin enters {string} as the EIN and clicks Next', async ({}, tin: string) => {
  const p = companyDetails();
  await p.einRadio.check({ force: true });
  await p.enterTin(tin);
  await p.nextButton.click();
});

When('the Group Admin enters the Tax ID of another group from the test data and clicks Next', async () => {
  const p = companyDetails();
  await p.einRadio.check({ force: true });
  await p.enterTin(scenario.data.taxIdOfAnotherGroup);
  await p.nextButton.click();
});

Then('Enrollment Dates shows the group name, both open enrollment dates and the Previous and Next buttons', async ({ page, $testInfo }) => {
  const p = enrollmentDates();
  await expect(page.getByText(scenario.data.groupName, { exact: true }).last()).toBeVisible();
  await expect(page.locator('label[for="startDateValue"]')).toHaveText('Open Enrollment Start Date');
  await expect(page.locator('label[for="endDateValue"]')).toHaveText('Open Enrollment End Date');
  await expect(p.requiredMarker('startDateValue')).toHaveCount(1);
  await expect(p.requiredMarker('endDateValue')).toHaveCount(1);
  await expect(p.startDateInput).toBeEditable();
  await expect(p.endDateInput).toBeEditable();
  await expect(p.previousButton).toBeEnabled();
  await expect(p.nextButton).toBeEnabled();
  await evidence(page, $testInfo, 'enrollment dates');
});

When('the Group Admin clears both open enrollment dates and clicks Next', async () => {
  const p = enrollmentDates();
  await p.enterDate(p.startDateInput, '');
  await p.enterDate(p.endDateInput, '');
  await p.nextButton.click();
});

Then('{string} is shown for the open enrollment start date and end date', async ({ page, $testInfo }, message: string) => {
  const p = enrollmentDates();
  await expect(p.fieldError('startDateValue')).toHaveText(message);
  await expect(p.fieldError('endDateValue')).toHaveText(message);
  await evidence(page, $testInfo, 'enrollment dates required');
});

When('the Group Admin enters open enrollment from {string} to {string} and clicks Next', async ({}, start: string, end: string) => {
  const p = enrollmentDates();
  await p.enterDate(p.startDateInput, resolveString(start));
  await p.enterDate(p.endDateInput, resolveString(end));
  await p.page.locator('label[for="startDateValue"]').click();
  await p.nextButton.click();
});

Then('the end date shows the message {string}', async ({ page, $testInfo }, message: string) => {
  await expect(enrollmentDates().fieldError('endDateValue')).toHaveText(message);
  await expect(page).toHaveURL(/\/enrollment-dates\//);
  await evidence(page, $testInfo, 'end date before start date');
});

Then('the open enrollment dates are refused and Enrollment Dates stays open', async ({ page, $testInfo }) => {
  const dateMessage = page.getByTestId(/^errorAt_(startDateValue|endDateValue)$/).first();
  // Wait for a date message or the next step
  await Promise.race([
    dateMessage.waitFor({ timeout: 20000 }),
    page.waitForURL((url) => !/\/enrollment-dates\//.test(url.pathname), { timeout: 20000 }),
  ]).catch(() => undefined);
  await evidence(page, $testInfo, 'out-of-range open enrollment dates');
  await expect(page, 'Out-of-range dates must not be saved').toHaveURL(/\/enrollment-dates\//);
  await expect(dateMessage, 'A message explains the allowed dates').toBeVisible();
});

/** The 15th of the month before the effective date of the group of this run. */
function lastOpenEnrollmentDay(): Date {
  const [m, , y] = readRunState().effectiveDate.split('/').map(Number);
  return new Date(y, m - 2, 15);
}

Then('the open enrollment end date is the 15th of the month before the effective date', async ({ page, $testInfo }) => {
  const fifteenth = lastOpenEnrollmentDay();
  const expected = `${String(fifteenth.getMonth() + 1).padStart(2, '0')}/15/${fifteenth.getFullYear()}`;
  await expect(enrollmentDates().endDateInput).toHaveValue(expected);
  await evidence(page, $testInfo, 'default end date');
});

When('the Group Admin clicks Previous', async () => {
  await census().previousButton.click();
});

When('the Group Admin clicks Next', async () => {
  await enrollmentDates().nextButton.click();
});

Then('the saved open enrollment dates are shown', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'enrollmentDatesSaved', 'Saving the open enrollment dates');
  const s = readRunState();
  await expect(enrollmentDates().startDateInput).toHaveValue(s.openEnrollmentStart);
  await expect(enrollmentDates().endDateInput).toHaveValue(s.openEnrollmentEnd);
});

/** Opens each Hybrid set-up step and returns its visible text. */
async function setupStepTexts(): Promise<Record<string, string>> {
  const texts: Record<string, string> = {};
  for (const step of Object.keys(STEP_PATH)) {
    const id = readRunState().groupId;
    if (step === 'Company Details') await companyDetails().open(id);
    else if (step === 'Enrollment Dates') await enrollmentDates().open(id);
    else await census().open(id);
    await pageObject<WelcomeModal>('Welcome Modal').dismissIfShown();
    texts[step] = await companyDetails().page.locator('body').innerText();
  }
  return texts;
}

Then('no Hybrid set-up step shows {string} or {string}', async ({}, first: string, second: string) => {
  for (const [step, text] of Object.entries(await setupStepTexts())) {
    expect(text, `${step} shows "${first}"`).not.toContain(first);
    expect(text, `${step} shows "${second}"`).not.toContain(second);
  }
});

Then('no Hybrid set-up step says {string}', async ({ page, $testInfo }, word: string) => {
  for (const [step, text] of Object.entries(await setupStepTexts())) {
    expect(text, `${step} says "${word}"`).not.toMatch(new RegExp(word, 'i'));
  }
  await evidence(page, $testInfo, 'member census wording');
});

When('the Group Admin enters the open enrollment dates from the test data and clicks Next', async () => {
  const p = enrollmentDates();
  const oe = scenario.data.openEnrollment;
  await p.enterDate(p.startDateInput, oe.startDate);
  await p.enterDate(p.endDateInput, oe.endDate);
  await p.page.locator('label[for="startDateValue"]').click();
  await expect(p.startDateInput).toHaveValue(oe.startDate);
  await expect(p.endDateInput).toHaveValue(oe.endDate);
  await p.nextButton.click();
  saveRunState({ enrollmentDatesSaved: true, openEnrollmentStart: oe.startDate, openEnrollmentEnd: oe.endDate });
});

Then('Member Census shows the upload area, the template link and the members table', async ({ page, $testInfo }) => {
  const p = census();
  await expect(p.uploadHeading).toContainText('Upload Member Census');
  await expect(p.uploadGuide).toContainText('How to upload your census');
  await expect(p.templateButton).toBeVisible();
  await expect(p.uploadArea.first()).toContainText('Excel .xls or .xlsx');
  await expect(p.membersTable).toContainText('Member Name');
  await expect(p.membersTable).toContainText('Eligibility Class');
  await expect(p.previousButton).toBeEnabled();
  await expect(p.completeSetupButton).toBeVisible();
  await evidence(page, $testInfo, 'member census');
});

When('the Group Admin uploads {string} as the census', async ({}, file: string) => {
  await census().uploadCensus(file);
});

Then('the census upload shows {string}', async ({ page, $testInfo }, message: string) => {
  await expect(census().uploadArea.first(), 'Wrong file type message in the upload area').toContainText(message);
  await evidence(page, $testInfo, 'census invalid file');
});

When('the Group Admin downloads the census file template', async ({ page, $testInfo }) => {
  const [download] = await Promise.all([page.waitForEvent('download'), census().templateButton.click()]);
  expect(download.suggestedFilename(), 'Template is an Excel file').toMatch(/\.xlsx$/);
  kept.template = $testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(kept.template);
});

Then('the template is an Excel file with the sheets {string} and {string}', async ({}, first: string, second: string) => {
  expect(readSpreadsheet(kept.template!).sheets).toEqual(expect.arrayContaining([first, second]));
});

Then('the template has the census columns', async () => {
  const { texts } = readSpreadsheet(kept.template!);
  for (const column of CENSUS_COLUMNS) expect(texts, `Template column "${column}"`).toContain(column);
});

When('the Group Admin uploads a census where two members share one email address', async ({ page, $testInfo }) => {
  const [first, second] = scenario.data.draftMembers as CensusMember[];
  const file = writeCensusFile(`hybrid-census-duplicate-email-${runId()}.xlsx`, [first, { ...second, email: first.email }]);
  await census().uploadCensus(file);
  await census().waitForUploadResult();
  await evidence(page, $testInfo, 'census with a duplicate email');
});

Then('both members are reported with {string}', async ({}, message: string) => {
  const p = census();
  await expect(p.uploadStatus).toHaveText('Needs attention');
  await expect(p.membersNeedingAttention).toHaveText('2');
  for (const m of (scenario.data.draftMembers as CensusMember[]).slice(0, 2)) {
    const error = p.rowErrors.filter({ hasText: `${m.firstName} ${m.lastName}` });
    await expect(error, `${m.firstName} ${m.lastName} is reported`).toHaveCount(1);
    await expect(error).toContainText(message);
  }
});

When('the Group Admin notes the members listed on the census', async () => {
  kept.members = await census().memberNames.allInnerTexts();
});

When('the Group Admin uploads an Excel file that is not a census', async () => {
  const file = writeSpreadsheet(`not-a-census-${runId()}.xlsx`, 'Budget', [['Item', 'Cost'], ['Paper', '12'], ['Ink', '30']]);
  await census().uploadCensus(file);
  await census().waitForUploadResult();
});

Then('the upload shows {string} and asks for the template columns', async ({ page, $testInfo }, message: string) => {
  // Page uses a curly apostrophe (couldn’t)
  await expect(page.getByText(new RegExp(message.replace(/'/g, '.'))).first()).toBeVisible();
  await expect(page.getByText(/missing expected columns/)).toBeVisible();
  await evidence(page, $testInfo, 'file that is not a census');
});

Then('the census still lists the same members', async () => {
  await expect.poll(() => census().memberNames.allInnerTexts(), { message: 'Members are unchanged' }).toEqual(kept.members);
});

When('the Group Admin deletes the first member from its Actions menu', async () => {
  const p = census();
  kept.deletedMember = (await p.firstMemberName.innerText()).trim();
  await p.firstMemberActions.click();
  await p.deleteMenuItem.click();
});

Then('the member is no longer listed, also after the page is reloaded', async ({ page, $testInfo }) => {
  const p = census();
  await expect(p.memberRow(kept.deletedMember!), `${kept.deletedMember} is deleted`).toHaveCount(0);
  await evidence(page, $testInfo, 'member deleted');
  await p.open(readRunState().groupId);
  await expect(p.memberNames.first()).toBeVisible();
  await expect(p.memberRow(kept.deletedMember!), `${kept.deletedMember} stays deleted`).toHaveCount(0);
});

function memberRows(includeMissingEmail: boolean): CensusMember[] {
  const d = scenario.data;
  return includeMissingEmail ? [...d.draftMembers, d.memberWithoutEmail] : [...d.members];
}

When('the Group Admin uploads a census with the test members and one member without an email address', async ({ page, $testInfo }) => {
  const file = writeCensusFile(`hybrid-census-missing-email-${runId()}.xlsx`, memberRows(true));
  await census().uploadCensus(file);
  await census().waitForUploadResult();
  await expect(census().memberNames.first()).toBeVisible({ timeout: 60000 });
  await evidence(page, $testInfo, 'census with a member without email');
});

const CENSUS_COLUMN: Record<string, keyof CensusMember> = {
  'Last Name': 'lastName', Birthdate: 'birthDate', Sex: 'sex', Zip: 'zipCode', 'Address 1': 'address1', 'Email Address': 'email',
};

function memberWithProblem(column: string, value: string): CensusMember {
  const key = CENSUS_COLUMN[column];
  if (!key) throw new Error(`Unknown census column "${column}"`);
  const base: CensusMember = { ...scenario.data.memberWithoutEmail, email: resolveString('{MAILBOX:memberbad-{RUN}}') };
  // Value may hold a placeholder like {YEAR+3}
  return { ...base, [key]: resolveString(value) };
}

When('the Group Admin uploads a census with the test members and one member with {string} set to {string}', async ({ page, $testInfo }, column: string, value: string) => {
  const bad = memberWithProblem(column, value);
  const file = writeCensusFile(`hybrid-census-bad-${column.replace(/\W+/g, '')}-${runId()}.xlsx`, [...scenario.data.draftMembers, bad]);
  await census().uploadCensus(file);
  await census().waitForUploadResult();
  await evidence(page, $testInfo, `census with ${column} = "${value}"`);
});

Then('the member with the error is not listed on the census', async ({ page, $testInfo }) => {
  const bad: CensusMember = scenario.data.memberWithoutEmail;
  await evidence(page, $testInfo, 'members after upload with an error');
  await expect(census().membersTable, `${bad.firstName} (the row with the error) must not be added`).not.toContainText(bad.firstName);
});

When('the Group Admin uploads a census with the draft members', async () => {
  const file = writeCensusFile(`hybrid-census-draft-${runId()}.xlsx`, [...scenario.data.draftMembers]);
  await census().uploadCensus(file);
  await census().waitForUploadResult();
  await expect(census().uploadStatus).toHaveText('Complete', { timeout: 60000 });
});

When('the Group Admin uploads the same draft census again', async () => {
  const file = writeCensusFile(`hybrid-census-draft-again-${runId()}.xlsx`, [...scenario.data.draftMembers]);
  await census().uploadCensus(file);
  await census().waitForUploadResult();
});

Then('the upload summary shows every draft member as successful and none with errors', async ({ page, $testInfo }) => {
  const p = census();
  const n = scenario.data.draftMembers.length;
  await expect(p.uploadStatus).toHaveText('Complete', { timeout: 60000 });
  await evidence(page, $testInfo, 'same census uploaded again');
  await expect(p.membersNeedingAttention, 'Members already on the census are updated, not reported as errors').toHaveText('0');
  await expect(p.successfulMembers).toHaveText(String(n));
});

When('the Group Admin deletes every member from the census', async ({ page, $testInfo }) => {
  const p = census();
  await p.deleteAllMembers();
  await expect(p.noMembersText, 'All census rows deleted').toBeVisible({ timeout: 30000 });
  await evidence(page, $testInfo, 'census cleared');
});

When('the Group Admin uploads a census with the replacement members', async () => {
  const file = writeCensusFile(`hybrid-census-replacement-${runId()}.xlsx`, [...scenario.data.replacementMembers]);
  await census().uploadCensus(file);
  await census().waitForUploadResult();
});

Then('only the replacement members are listed on the census', async ({ page, $testInfo }) => {
  const p = census();
  await expect(p.uploadStatus).toHaveText('Complete', { timeout: 60000 });
  await evidence(page, $testInfo, 'census after replacement upload');
  const n = scenario.data.replacementMembers.length;
  await expect(p.membersTable, 'People missing from the new file are removed from the census').toContainText(`Displaying 1–${n} of ${n} results`);
});

When('the Group Admin uploads a census with the test members', async () => {
  const file = writeCensusFile(`hybrid-census-${runId()}.xlsx`, memberRows(false));
  await census().uploadCensus(file);
  await census().waitForUploadResult();
});

When('the Group Admin completes the set-up and confirms the invitations', async ({ $testInfo }) => {
  // Earlier steps must be done, so the census is the only reason for the error
  requireFromRun($testInfo, 'companyDetailsSaved', 'Completing Company Details');
  requireFromRun($testInfo, 'enrollmentDatesSaved', 'Saving the open enrollment dates');
  const p = census();
  await p.completeSetupButton.click();
  await expect(p.confirmDialog).toBeVisible();
  await p.confirmCompleteButton.click();
});

Then('Member Census stays open', async ({ page }) => {
  await expect(page).toHaveURL(/\/employee-census\//);
  await expect(census().completeSetupButton).toBeVisible();
});

Then('the upload summary reports {int} member with errors', async ({ page, $testInfo }, n: number) => {
  await evidence(page, $testInfo, 'census upload summary');
  await expect(census().uploadStatus).toHaveText('Needs attention');
  await expect(census().membersNeedingAttention, 'Upload summary "Need attention" count').toHaveText(String(n));
  const bad: CensusMember = scenario.data.memberWithoutEmail;
  await expect(census().rowErrors.filter({ hasText: new RegExp(`${bad.firstName}|${bad.lastName}`) }), 'The row with the error is listed').toHaveCount(1);
});

Then('the upload summary shows every test member as successful and none with errors', async ({ page, $testInfo }) => {
  const p = census();
  const n = scenario.data.members.length;
  await expect(p.uploadStatus).toHaveText('Complete', { timeout: 60000 });
  await expect(p.totalMembers).toHaveText(String(n));
  await expect(p.successfulMembers).toHaveText(String(n));
  await expect(p.membersNeedingAttention).toHaveText('0');
  await expect(p.rowErrors).toHaveCount(0);
  await evidence(page, $testInfo, 'valid census uploaded');
});

Then('every test member is listed in the class {string}', async ({}, cls: string) => {
  const p = census();
  const members = scenario.data.members;
  await expect(p.membersTable).toContainText(`Displaying 1–${members.length} of ${members.length} results`);
  for (const m of members) {
    const row = p.memberRow(`${m.lastName}, ${m.firstName}`);
    await expect(row, `${m.firstName} ${m.lastName} listed`).toHaveCount(1);
    await expect(row).toContainText(m.email);
    await expect(row).toContainText(cls);
  }
  saveRunState({ censusUploaded: true, censusUploadedAt: new Date().toISOString(), censusMembers: members.map((m: any) => `${m.lastName}, ${m.firstName}`) });
});

Then('Member Census warns that a new upload replaces the current census', async () => {
  await expect(census().replaceWarning).toContainText('Uploading a new file replaces your current census');
});

When('the Group Admin clicks Complete Setup', async ({ $testInfo }) => {
  // Complete Setup needs every step done; a missing step is Blocked, not Failed
  requireFromRun($testInfo, 'companyDetailsSaved', 'Completing Company Details');
  requireFromRun($testInfo, 'enrollmentDatesSaved', 'Saving the open enrollment dates');
  requireFromRun($testInfo, 'censusUploaded', 'Uploading a valid census');
  await census().completeSetupButton.click();
});

Then('the confirmation {string} is shown with Cancel and Complete Setup', async ({ page, $testInfo }, text: string) => {
  const p = census();
  await expect(p.confirmDialog).toContainText('Please Confirm');
  await expect(p.confirmDialog).toContainText(text);
  await expect(p.confirmCancelButton).toBeEnabled();
  await expect(p.confirmCompleteButton).toBeEnabled();
  await evidence(page, $testInfo, 'complete setup confirmation');
});

When('the Group Admin confirms Complete Setup', async ({ $testInfo }) => {
  onlyOncePerRun($testInfo, 'setupConfirmedAt', 'Completing the Hybrid set-up');
  saveRunState({ setupConfirmedAt: new Date().toISOString() });
  await census().confirmCompleteButton.click();
});

Then('the set-up completion page is displayed', async ({ page, $testInfo }) => {
  await expect(page, 'Complete Setup leaves the census step').not.toHaveURL(/\/employee-census\//, { timeout: 90000 });
  await expect(page.getByText(/all set/i).first()).toBeVisible();
  await evidence(page, $testInfo, 'set-up completed');
  saveRunState({ setupCompleted: true, setupCompletedAt: readRunState().setupConfirmedAt ?? new Date().toISOString() }, { userStatusChanged: true });
});

Then('the Portal Admin sees the group is no longer {string} or {string}', async ({ page, $testInfo }, a: string, b: string) => {
  await signIn(page, portalAdmin());
  const g = pageObject<GroupAccountPage>('Group Account Page');
  await g.open(readRunState().groupId);
  await expect(g.accountStatus).toBeVisible();
  await expect(g.accountStatus).not.toHaveText(new RegExp(`^(${a}|${b})$`, 'i'));
  await evidence(page, $testInfo, 'group status after set-up');
});

When('the Portal Admin opens the group account page', async () => {
  await pageObject<GroupAccountPage>('Group Account Page').open(readRunState().groupId);
});

Then('the group page tabs are exactly {string}, {string} and {string}', async ({ page, $testInfo }, a: string, b: string, c: string) => {
  const tabs = page.getByRole('navigation').filter({ has: page.getByRole('button', { name: a, exact: true }) }).getByRole('button');
  await expect(tabs).toHaveText([a, b, c]);
  await evidence(page, $testInfo, 'group page tabs');
});

Then('the Federal Tax ID shows only its last 4 digits', async () => {
  const tin = String(scenario.data.companyDetails.tin);
  const shown = pageObject<GroupAccountPage>('Group Account Page').federalTaxId;
  await expect(shown).toContainText(`**-***${tin.slice(-4)}`);
  await expect(shown).not.toContainText(tin);
});

// Set-up started by the Portal Admin for a second group of the run
const secondGroup = () => ({ ...scenario.data, ...scenario.data.secondGroup });

When('the Portal Admin enters valid details for a second Hybrid group', async ({ page, $testInfo }) => {
  await addGroup().fillHybridGroup(secondGroup());
  await evidence(page, $testInfo, 'second group details entered');
});

When('the Portal Admin clicks Start Group Set-Up', async ({ page, $testInfo }) => {
  onlyOncePerRun($testInfo, 'secondGroupId', 'Creating the second group');
  await addGroup().startGroupSetUpButton.click();
  await expect(page).toHaveURL(/\/groups\/hybrid\/company-details\/[0-9a-f-]{36}$/, { timeout: 60000 });
  saveRunState({ secondGroupId: page.url().split('/').pop(), secondGaEmail: secondGroup().groupAdmin.email });
});

Then('the set-up of the second group opens on step {string}', async ({ page, $testInfo }, step: string) => {
  await expect(page).toHaveURL(new RegExp(`/groups/hybrid/${STEP_PATH[step]}/${readRunState().secondGroupId}$`), { timeout: 60000 });
  await expect(companyDetails().groupNameInput).toHaveValue(secondGroup().groupName);
  await evidence(page, $testInfo, 'second group company details');
});

When('the Portal Admin completes Company Details and Enrollment Dates of the second group', async ({ page, $testInfo }) => {
  const id = readRunState().secondGroupId;
  const c = companyDetails();
  if (!(await c.sameAsBusinessAddress.isChecked())) await c.sameAsBusinessAddress.check({ force: true });
  await c.chooseOption(c.organizationTypeSelect, scenario.data.companyDetails.organizationType);
  await c.einRadio.check({ force: true });
  await c.enterTin(secondGroup().tin);
  await c.nextButton.click();
  await expect(page).toHaveURL(new RegExp(`/groups/hybrid/enrollment-dates/${id}$`), { timeout: 60000 });
  const e = enrollmentDates();
  const oe = scenario.data.openEnrollment;
  await e.enterDate(e.startDateInput, oe.startDate);
  await e.enterDate(e.endDateInput, oe.endDate);
  await e.page.locator('label[for="startDateValue"]').click();
  await e.nextButton.click();
  await expect(page).toHaveURL(new RegExp(`/groups/hybrid/employee-census/${id}$`), { timeout: 60000 });
});

Then('Member Census offers {string} and {string} but not Complete Setup', async ({ page, $testInfo }, send: string, previous: string) => {
  await expect(page.getByRole('button', { name: send, exact: true })).toBeEnabled();
  await expect(page.getByRole('button', { name: previous, exact: true })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Complete Setup', exact: true })).toHaveCount(0);
  await evidence(page, $testInfo, 'second group census as portal admin');
});

When('the Portal Admin clicks Save and Send to Group', async ({ page }) => {
  await page.getByRole('button', { name: 'Save and Send to Group', exact: true }).click();
});

Then('the confirmation {string} is shown with {string} and {string}', async ({ page, $testInfo }, text: string, cancel: string, confirm: string) => {
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Please Confirm');
  await expect(dialog).toContainText(text);
  await expect(dialog.getByRole('button', { name: cancel, exact: true })).toBeEnabled();
  await expect(dialog.getByRole('button', { name: confirm, exact: true })).toBeEnabled();
  await evidence(page, $testInfo, 'save and send confirmation');
});

When('the Portal Admin confirms Save and Send', async ({ page, $testInfo }) => {
  onlyOncePerRun($testInfo, 'secondGroupSentAt', 'Sending the second group to its Group Admin');
  saveRunState({ secondGroupSentAt: new Date().toISOString() });
  await page.getByRole('dialog').getByRole('button', { name: 'Save and Send', exact: true }).click();
  await expect(page).not.toHaveURL(/\/employee-census\//, { timeout: 60000 });
  await evidence(page, $testInfo, 'second group sent');
});

Then('the Group Admin of the second group receives the email {string}', async ({}, subject: string) => {
  const s = readRunState();
  const mail = await waitForMessage(s.secondGaEmail, subject, new Date(s.secondGroupSentAt));
  expect(mail.links.some((l) => /\/account-invitation\?/.test(l)), 'Invitation email has the activation link').toBeTruthy();
});

// Member invitations
const enrollmentLink = () => {
  const link = (readRunState().memberInviteLinks ?? []).find((l: string) => /\/member-onboarding/.test(l));
  expect(link, 'The invitation has a member-onboarding link').toBeTruthy();
  return link as string;
};

Then("the enrollment link in the members' invitation uses the agent's website suffix", async ({ $testInfo }) => {
  const suffix = requireFromRun($testInfo, 'agentSuffix', 'Adding the agent');
  expect(enrollmentLink()).toContain(`/${suffix}/member-onboarding`);
});

When('a member opens the enrollment link from the invitation', async ({ page, $testInfo }) => {
  requireFromRun($testInfo, 'memberInviteLinks', 'The member invitations');
  await page.context().clearCookies();
  await page.goto(enrollmentLink());
});

Then('the member sign-up asks for the email address and offers Send Code and Sign In', async ({ page, $testInfo }) => {
  await expect(page.getByText('Getting Started', { exact: true })).toBeVisible({ timeout: 60000 });
  await expect(page.getByRole('textbox', { name: 'Email Address' })).toBeEditable();
  await expect(page.getByRole('button', { name: 'Send Code', exact: true })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeEnabled();
  await evidence(page, $testInfo, 'member sign-up');
});

When('the Group Admin opens Members', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'setupCompletedAt', 'Completing the Hybrid set-up');
  const g = pageObject<GroupAccountPage>('Group Account Page');
  await g.open(readRunState().groupId);
  await g.tab('Members').click();
});

Then('every test member is listed with the enrollment status {string}', async ({ page, $testInfo }, status: string) => {
  const g = pageObject<GroupAccountPage>('Group Account Page');
  const table = page.getByTestId('tableCard').getByRole('table');
  await expect(g.tableRow(scenario.data.members[0].lastName)).toBeVisible();
  const headers = await table.getByRole('row').first().getByRole('cell').allInnerTexts();
  const statusColumn = headers.findIndex((h) => h.trim() === 'Status');
  expect(statusColumn, 'Members table has a Status column').toBeGreaterThan(-1);
  for (const m of scenario.data.members as CensusMember[]) {
    const row = g.tableRow(`${m.lastName}, ${m.firstName}`);
    await expect(row, `${m.lastName}, ${m.firstName} is listed`).toHaveCount(1);
    await expect(row.getByRole('cell').nth(statusColumn), `Status of ${m.lastName}, ${m.firstName}`).toHaveText(status);
  }
  await evidence(page, $testInfo, 'members status');
});

// ---------- Table checks (one sign-in for all rows) ----------

Then('each of these group values is refused with its message:', async ({ page, $testInfo }, table: DataTable) => {
  const p = addGroup();
  for (const { field, value, message } of table.hashes()) {
    const v = resolveString(value);
    if (field === 'Requested Effective Date') await p.enterDate(p.effectiveDateInput, v);
    else await p.enterAndLeave(p.inputFor(field), v);
    await p.sendToGroupButton.click();
    await expect.soft(p.fieldError(fieldId(field)), `"${value}" in "${field}"`).toHaveText(message);
    await evidence(page, $testInfo, `${field} ${value}`);
  }
});

Then('each of these Tax IDs is refused with {string} and Company Details stays open:', async ({ page, $testInfo }, message: string, table: DataTable) => {
  const p = companyDetails();
  for (const { tin } of table.hashes()) {
    await p.einRadio.check({ force: true });
    await p.enterTin(tin);
    await p.nextButton.click();
    await expect.soft(p.fieldError('taxIdentificationNumberMasked'), `Tax ID "${tin}"`).toHaveText(message);
    await expect(page, 'Company Details must not be saved').toHaveURL(/\/company-details\//);
    await evidence(page, $testInfo, `tax id ${tin}`);
  }
});

Then('each of these census problems is reported as 1 member with errors:', async ({ page, $testInfo }, table: DataTable) => {
  const p = census();
  const bad: CensusMember = scenario.data.memberWithoutEmail;
  for (const { problem, column, value } of table.hashes()) {
    await p.deleteAllMembers();
    await expect(p.noMembersText, 'All census rows deleted').toBeVisible({ timeout: 30000 });
    const file = writeCensusFile(`hybrid-census-bad-${column.replace(/\W+/g, '')}-${runId()}.xlsx`, [...scenario.data.draftMembers, memberWithProblem(column, value)]);
    await p.uploadCensus(file);
    await p.waitForUploadResult();
    await evidence(page, $testInfo, `census with ${problem}`);
    await expect.soft(p.uploadStatus, `Census with ${problem}`).toHaveText('Needs attention');
    await expect.soft(p.membersNeedingAttention, `Census with ${problem}: "Need attention" count`).toHaveText('1');
    await expect.soft(p.rowErrors.filter({ hasText: new RegExp(`${bad.firstName}|${bad.lastName}`) }), `Census with ${problem}: the row is listed`).toHaveCount(1);
  }
});

Then('each of these old set-up links opens the Hybrid set-up on its step:', async ({ page, $testInfo }, table: DataTable) => {
  const groupId = readRunState().groupId;
  for (const { 'old page': oldPage, step } of table.hashes()) {
    await page.goto(`/groups/${OLD_SETUP_PATH[oldPage]}/${groupId}`);
    await expect.soft(page, `Old "${oldPage}" link`).toHaveURL(new RegExp(`/groups/hybrid/${STEP_PATH[step]}/${groupId}`), { timeout: 60000 });
    await evidence(page, $testInfo, `old link ${oldPage}`);
  }
});

Given('the Hybrid set-up of this run is complete', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'groupId', 'Creating the Hybrid group');
  requireFromRun($testInfo, 'setupCompleted', 'Completing the Hybrid set-up');
});
