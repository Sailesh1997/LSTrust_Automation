import { expect } from '@playwright/test';
import { createBdd, DataTable } from 'playwright-bdd';
import { DashboardPage, LsTrustLoginPage, PortalShell, UserProfilePage } from '../../pages/lstrust/auth-pages';
import { EnrollQuotePage, EnrollShell } from '../../pages/lstrust/consumer-pages';
import { evidence, pageObject, requireFromRun, scenario, signInCreatedUser } from './common.steps';
import { newAccountPassword, portalAdmin } from '../../support/lstrust/credentials';
import { loadDataSet, readDataSet, readRunState } from '../../support/lstrust/test-data';

const { Given, When, Then } = createBdd();

const shell = () => pageObject<PortalShell>('Portal Shell');
const login = () => pageObject<LsTrustLoginPage>('LS Trust Login Page');
const dashboard = () => pageObject<DashboardPage>('Dashboard Page');
const profile = () => pageObject<UserProfilePage>('User Profile Page');
const enroll = () => pageObject<EnrollShell>('Enroll Shell');

/** "9125552450" as the portal shows it: "(912) 555-2450". */
const phone = (digits: string) => digits.replace(/^(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3');

/**
 * The sanity checks sign in as the users created earlier in this run by other features. This switches to that
 * feature's run state and test data, and adds the sanity data on top.
 */
function useUsersOf(feature: string): void {
  scenario.data = { ...loadDataSet(feature), ...readDataSet('sanity') };
}

// ---------- Sign-in page ----------

When('a visitor opens the sign-in page', async () => {
  await login().open();
});

When('the visitor signs in with an email address that has no account', async () => {
  await login().signIn(scenario.data.unknownUser);
});

When('the visitor signs in with both fields empty', async () => {
  const l = login();
  await l.emailInput.fill('');
  await l.passwordInput.fill('');
  await l.signInButton.click();
});

Then('the sign-in page is still displayed', async ({ page }) => {
  await expect(page).toHaveURL(/\/login/);
  await expect(login().signInButton).toBeVisible();
  await expect(shell().userMenu).toBeHidden();
});

Then('{string} is shown under the email and the password', async ({ page, $testInfo }, message: string) => {
  await expect(login().fieldError('email')).toHaveText(message);
  await expect(login().fieldError('password')).toHaveText(message);
  await evidence(page, $testInfo, 'sign-in required fields');
});

// ---------- Users of this run ----------

Given('the agent onboarded earlier in this run is signed in', async ({ page, $testInfo }) => {
  useUsersOf('producer-onboarding');
  requireFromRun($testInfo, 'agentOnboarded', 'The agent onboarding');
  await signInCreatedUser(page, readRunState().agentEmail);
  await expect(shell().userRole).toHaveText('Principal Agent');
});

Given('the Group Admin who completed the set-up earlier in this run is signed in', async ({ page, $testInfo }) => {
  useUsersOf('group-onboarding');
  requireFromRun($testInfo, 'setupCompleted', 'Completing the Hybrid set-up');
  await signInCreatedUser(page, readRunState().gaEmail);
  await expect(shell().userRole).toHaveText('Group Admin');
});

Given('the consumer who created an account earlier in this run', async ({ $testInfo }) => {
  useUsersOf('e2e-onboarding');
  requireFromRun($testInfo, 'consumerAccountCreated', 'Creating the consumer account');
  requireFromRun($testInfo, 'agentSuffix', 'Adding the agent');
});

// ---------- Portal shell ----------

Then('the header shows the role {string} and the agency of the agent', async ({ page, $testInfo }, role: string) => {
  await expect(shell().userRole).toHaveText(role);
  await expect(shell().agencyName).toHaveText(scenario.data.agency.agencyName);
  await evidence(page, $testInfo, 'header');
});

Then('the menu shows exactly:', async ({ page, $testInfo }, table: DataTable) => {
  const items = table.hashes().map((r) => r.item);
  await expect(shell().sideMenu.getByRole('link')).toHaveText(items);
  await evidence(page, $testInfo, 'menu');
});

When('the user opens {string} from the menu', async ({ page }, item: string) => {
  await shell().menuLink(item).click();
  await page.waitForLoadState('domcontentloaded');
});

Then('each of these menu pages opens with its title:', async ({ page, $testInfo }, table: DataTable) => {
  for (const { item, title, path } of table.hashes()) {
    await shell().menuLink(item).click();
    await expect(page, `"${item}" opens ${path}`).toHaveURL(new RegExp(`${path.replace(/[/]/g, '\\/')}`));
    await expect(shell().pageTitle(title), `"${item}" shows the title "${title}"`).toBeVisible({ timeout: 30000 });
    await evidence(page, $testInfo, `menu page ${item}`);
  }
});

Then('the Group Admin is on My Account of the group', async ({ page, $testInfo }) => {
  await expect(page).toHaveURL(new RegExp(`/view-account/${readRunState().groupId}`), { timeout: 30000 });
  await evidence(page, $testInfo, 'group admin home');
});

// ---------- Dashboard ----------

Then('the dashboard shows these tiles, each with a count:', async ({ page, $testInfo }, table: DataTable) => {
  for (const { tile } of table.hashes()) {
    await expect(dashboard().tile(tile), `Dashboard tile "${tile}"`).toBeVisible({ timeout: 30000 });
    await expect(dashboard().tile(tile)).toHaveText(/\d/);
  }
  await evidence(page, $testInfo, 'dashboard');
});

Then('the dashboard shows the search box, My Activities and My Work List', async () => {
  const d = dashboard();
  await expect(d.search).toBeVisible();
  await expect(d.myActivities).toBeVisible();
  await expect(d.myWorkList).toBeVisible();
});

// ---------- My User Profile ----------

Then("the profile shows the Portal Admin's role, status and email", async ({ page, $testInfo }) => {
  const p = profile();
  await expect(p.role).toHaveText('Portal Admin', { timeout: 30000 });
  await expect(p.status).toHaveText(/^active$/i);
  await expect(p.email).toHaveText(portalAdmin().email);
  await expect(p.editButton).toBeVisible();
  await evidence(page, $testInfo, 'portal admin profile');
});

Then("the profile shows the agent's name, role, status, email, mobile phone and agency", async ({ page, $testInfo }) => {
  const p = profile();
  const { agent, agency } = scenario.data;
  await expect(p.fullName).toHaveText(`${agent.firstName} ${agent.lastName}`, { timeout: 30000 });
  await expect(p.role).toHaveText('Principal Agent');
  await expect(p.status).toHaveText(/^active$/i);
  await expect(p.email).toHaveText(readRunState().agentEmail);
  await expect(p.mobilePhone).toHaveText(phone(agent.mobilePhone));
  await expect(p.affiliation).toHaveText(agency.agencyName);
  await evidence(page, $testInfo, 'agent profile');
});

Then("the profile shows the Group Admin's name, role, status, email, phone, title and group", async ({ page, $testInfo }) => {
  const p = profile();
  const ga = scenario.data.groupAdmin;
  await expect(p.fullName).toHaveText(`${ga.firstName} ${ga.lastName}`, { timeout: 30000 });
  await expect(p.role).toHaveText('Group Admin');
  await expect(p.status).toHaveText(/^active$/i);
  await expect(p.email).toHaveText(readRunState().gaEmail);
  await expect(p.phone).toHaveText(phone(ga.phone));
  await expect(p.jobTitle).toHaveText(ga.title);
  await expect(p.affiliation).toHaveText(scenario.data.groupName);
  await evidence(page, $testInfo, 'group admin profile');
});

// ---------- Sign out ----------

Then('the portal sign-in page is displayed and Back does not reopen the portal', async ({ page, $testInfo }) => {
  await expect(page).toHaveURL(/\/login/, { timeout: 30000 });
  await expect(login().signInButton).toBeVisible();
  await evidence(page, $testInfo, 'signed out');
  await page.goBack();
  await expect(login().signInButton).toBeVisible({ timeout: 30000 });
  await expect(shell().userMenu).toBeHidden();
});

Then("the sign-in page of the agent's website is displayed", async ({ page, $testInfo }) => {
  await expect(page).toHaveURL(new RegExp(`/${readRunState().agentSuffix}/login`), { timeout: 30000 });
  await expect(login().signInButton).toBeVisible();
  await evidence(page, $testInfo, 'agent signed out');
});

// ---------- Consumer ----------

When("the consumer signs in on the agent's member login page", async () => {
  const s = readRunState();
  await login().open(s.agentSuffix);
  await login().signIn({ email: s.consumerEmail, password: newAccountPassword() });
  await expect(enroll().signOutButton, 'Consumer signed in').toBeVisible({ timeout: 60000 });
});

Then('the enrollment shows the consumer signed in with their name and email', async ({ page, $testInfo }) => {
  const c = scenario.data.consumer;
  await expect(enroll().signedInBox).toContainText(`${c.firstName} ${c.lastName}`);
  await expect(enroll().signedInBox).toContainText(readRunState().consumerEmail);
  await evidence(page, $testInfo, 'consumer signed in');
});

Then('the enrollment picks up after the details already saved, with the answers kept', async () => {
  // The details step is step 4 of 7; the consumer saved it in the end-to-end chain, so the enrollment resumes later.
  await expect(enroll().progress).toBeVisible();
  await expect(enroll().progress).toHaveAccessibleName(/^Step [5-7] of 7:/);
  await expect(enroll().answersSaved).toBeVisible();
});

When('the consumer signs out of the enrollment', async () => {
  await enroll().signOutButton.click();
});

Then('the quote page of the agent\'s website is shown with nobody signed in', async ({ page, $testInfo }) => {
  const q = pageObject<EnrollQuotePage>('Enroll Quote Page');
  await expect(q.heading).toBeVisible({ timeout: 30000 });
  await expect(q.signInButton).toBeVisible();
  await expect(enroll().signOutButton).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`/${readRunState().agentSuffix}/enroll`));
  await evidence(page, $testInfo, 'consumer signed out');
});
