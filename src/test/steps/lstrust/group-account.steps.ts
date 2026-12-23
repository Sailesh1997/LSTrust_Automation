import { test } from '../../../main/fixtures';
import { expect } from '@playwright/test';
import { createBdd, DataTable } from 'playwright-bdd';
import { GroupAccountPage } from '../../pages/lstrust/group-pages';
import { clickUntilUrl, evidence, pageObject, requireFromRun, scenario } from './common.steps';
import { readRunState } from '../../support/lstrust/test-data';

const { Given, When, Then } = createBdd(test);

const account = () => pageObject<GroupAccountPage>('Group Account Page');

// ---------- Values as the account page shows them ----------

/** A MM/DD/YYYY date as a Date. */
const parseDate = (mmddyyyy: string) => {
  const [m, d, y] = mmddyyyy.split('/').map(Number);
  return new Date(y, m - 1, d);
};
/** "Feb 1, 2027", as in the header and plan year. */
const shortDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
/** "01 February 2027", as in the enrollment journey. */
const journeyDate = (d: Date) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
/** "(912) 555-2390" from "9125552390". */
const phone = (digits: string) => digits.replace(/^(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3');

/** Values entered in Group Onboarding (run state), test data as fallback. */
const entered = () => {
  const s = readRunState();
  const d = scenario.data;
  return {
    effectiveDate: parseDate(s.effectiveDate ?? d.effectiveDate),
    openEnrollmentStart: parseDate(s.openEnrollmentStart ?? d.openEnrollment.startDate),
    openEnrollmentEnd: parseDate(s.openEnrollmentEnd ?? d.openEnrollment.endDate),
    censusUploadedAt: new Date(s.censusUploadedAt ?? s.setupCompletedAt),
    censusMembers: (s.censusMembers as string[] | undefined) ?? d.members.map((m: any) => `${m.lastName}, ${m.firstName}`),
  };
};

// ---------- Prerequisite and navigation ----------

Given('the Hybrid set-up of this run is complete', async ({ $testInfo }) => {
  requireFromRun($testInfo, 'groupId', 'Creating the Hybrid group');
  requireFromRun($testInfo, 'setupCompleted', 'Completing the Hybrid set-up');
});

When('the Group Admin opens My Account', async ({ page }) => {
  await clickUntilUrl(page, page.getByTestId('myAccount'), new RegExp(`/view-account/${readRunState().groupId}`));
  await account().enrollmentJourney.waitFor({ timeout: 60000 });
});

When('the Group Admin opens the account tab {string}', async ({}, tab: string) => {
  await account().tab(tab).click();
});

// ---------- Header and enrollment journey ----------

Then('the account header shows the group, status {string}, its group ID, effective date, agent and plan year', async ({ page, $testInfo }, status: string) => {
  const a = account();
  const d = scenario.data;
  const effective = entered().effectiveDate;
  const planYearEnd = new Date(effective.getFullYear() + 1, effective.getMonth(), effective.getDate() - 1);
  await expect(a.accountName).toContainText(d.groupName);
  await expect(a.accountStatus).toHaveText(new RegExp(`^${status}$`, 'i'));
  // Label and value have no space between them
  await expect(a.groupNumber).toContainText(/Group ID\s*W\d+/);
  await expect(a.effectiveDate).toContainText(new RegExp(`Effective\\s*${shortDate(effective)}`));
  await expect(a.agent).toContainText(new RegExp(`Agent\\s*${d.agent}`));
  await expect(a.planYear).toContainText(`${shortDate(effective)} – ${shortDate(planYearEnd)}`);
  await evidence(page, $testInfo, 'group account header');
});

Then('the enrollment journey shows {string} at {string}', async ({}, summary: string, progress: string) => {
  const j = account().enrollmentJourney;
  await expect(j).toContainText(summary);
  await expect(j).toContainText(progress);
});

// Open enrollment starts on the run day, so it is already completed
Then('the census upload and the open enrollment start are completed and the rest is upcoming, on the dates entered during set-up', async ({ page, $testInfo }) => {
  const a = account();
  const e = entered();
  const completed: [string, Date][] = [
    ['Member Census Uploaded', e.censusUploadedAt],
    ['Open Enrollment Starts', e.openEnrollmentStart],
  ];
  await expect(a.completedMilestones).toHaveCount(completed.length);
  for (const [i, [milestone, date]] of completed.entries()) {
    await expect(a.completedMilestones.nth(i)).toContainText(milestone);
    await expect(a.completedMilestones.nth(i)).toContainText(journeyDate(date));
  }
  const upcoming: [string, Date][] = [
    ['Open Enrollment Ends', e.openEnrollmentEnd],
    ['Plan Effective Date', e.effectiveDate],
  ];
  await expect(a.upcomingMilestones).toHaveCount(upcoming.length);
  for (const [i, [milestone, date]] of upcoming.entries()) {
    await expect(a.upcomingMilestones.nth(i)).toContainText(milestone);
    await expect(a.upcomingMilestones.nth(i)).toContainText(journeyDate(date));
  }
  await evidence(page, $testInfo, 'enrollment journey');
});

// ---------- Account Details ----------

Then('Company Information shows the details entered during set-up', async ({ page, $testInfo }) => {
  const a = account();
  const d = scenario.data;
  const address = `${d.address1}, ${d.city}, ${d.stateCode} ${d.zipCode}`;
  await expect(page.getByText(d.groupName, { exact: true }).last()).toBeVisible();
  await expect(a.businessAddress).toContainText(address);
  await expect(a.mailingAddress).toContainText(address);
  await expect(a.companyPhone).toContainText(phone(d.groupAdmin.phone));
  await expect(a.organizationType).toContainText(d.companyDetails.organizationType);
  // The Federal Tax ID is masked except for its last four digits.
  await expect(a.federalTaxId).toContainText(`**-***${String(d.companyDetails.tin).slice(-4)}`);
  const groupNumber = (await a.groupNumber.innerText()).match(/W\d+/)?.[0];
  await expect(a.groupIdDetail).toContainText(groupNumber!);
  await expect(a.enrollmentMethod).toContainText('Portal');
  await evidence(page, $testInfo, 'company information');
});

Then('the Group Administrator is shown with title, phone and email', async ({ page }) => {
  const a = account();
  const ga = scenario.data.groupAdmin;
  await expect(a.groupAdminName).toContainText(`${ga.firstName} ${ga.lastName}`);
  await expect(page.getByText(ga.title, { exact: true })).toBeVisible();
  await expect(page.getByText(ga.email, { exact: true })).toBeVisible();
  await expect(page.getByText(phone(ga.phone), { exact: true }).first()).toBeVisible();
});

Then('the Broker of Record is the selling agent of the group', async () => {
  const [lastName, firstName] = String(scenario.data.agent).split(', ');
  await expect(account().brokerAgentName).toContainText(`${firstName} ${lastName}`);
});

// ---------- Members, Emails and Email Settings ----------

Then('every census member is listed as {string} in the class {string} from the effective date', async ({ page, $testInfo }, status: string, cls: string) => {
  const a = account();
  const e = entered();
  const effective = e.effectiveDate.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
  await expect(page.getByText(`${e.censusMembers.length} Total`, { exact: true })).toBeVisible();
  for (const name of e.censusMembers) {
    const row = a.tableRow(name);
    await expect(row, `${name} listed`).toHaveCount(1);
    await expect(row).toContainText(cls);
    await expect(row).toContainText(status);
    await expect(row).toContainText(effective);
  }
  await evidence(page, $testInfo, 'account members');
});

Then('members can be added manually or from a census file', async () => {
  await expect(account().addMemberManuallyButton).toBeVisible();
  await expect(account().addMembersFromFileButton).toBeVisible();
});

Then('these emails are listed as {string}:', async ({ page, $testInfo }, status: string, table: DataTable) => {
  const a = account();
  for (const row of table.hashes()) {
    const email = a.tableRow(row.subject);
    await expect(email, `Email "${row.subject}" listed`).toHaveCount(1);
    await expect(email).toContainText(status);
    await expect(email).toContainText(/\d{2}\/\d{2}\/\d{4}/);
  }
  await evidence(page, $testInfo, 'account emails');
});

Then("Email Settings offer sending the enrollment emails from the Group Admin's own address", async ({ page, $testInfo }) => {
  const a = account();
  await expect(a.senderEmailSetup).toContainText('Send enrollment emails from your own address?');
  await expect(a.senderEmailSetup).toContainText(`Emails will be sent from ${scenario.data.groupAdmin.email}`);
  await expect(a.senderEmailSetup.getByRole('textbox', { name: 'Sender name (optional)' })).toBeEditable();
  await expect(a.senderEmailSetup).toContainText('free addresses such as Gmail cannot be used');
  await expect(a.useMyEmailButton).toBeEnabled();
  await evidence(page, $testInfo, 'email settings');
});
