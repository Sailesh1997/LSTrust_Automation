import path from 'path';
import { expect, Page, TestInfo } from '@playwright/test';
import { createBdd, DataTable } from 'playwright-bdd';
import { PageRegistry } from '../../../main/page-registry';
import { AbstractPage } from '../../../main/abstract-page';
import { LsTrustLoginPage, PortalShell, WelcomeModal } from '../../pages/lstrust/auth-pages';
import { portalAdmin, newAccountPassword } from '../../support/lstrust/credentials';
import { DataSet, loadDataSet, readDataSet, readRunState, runId } from '../../support/lstrust/test-data';
import { forgetSession, restoreSession, saveSession } from '../../support/lstrust/session-cache';
import { explainFailedWait, routeDevRequests, waitForFirewallCoolDown } from '../../support/lstrust/dev-network';

const { Before, Given, When, Then } = createBdd();

export const scenario: { data: DataSet } = { data: {} };

/**
 * Starts every scenario: waits out a recent firewall block, routes the portal's requests (cache + retries) and
 * registers the page objects. The generic web steps of src/main are not loaded for LS Trust, so this hook does their
 * set-up itself. No page is opened here: the first step of every scenario opens the page it needs (sign-in, an email
 * link or a page's open()), so the portal is not loaded twice.
 */
Before(async ({ page, $testInfo }) => {
  scenario.data = {};
  signedInAs = undefined;
  await waitForFirewallCoolDown($testInfo);
  await routeDevRequests(page);
  await PageRegistry.init(page, path.join(__dirname, '../../pages'));
});

export function pageObject<T extends AbstractPage>(name: string): T {
  const p = PageRegistry.getPageByName(name);
  if (!p) throw new Error(`Page object "${name}" is not registered (check src/test/pages/lstrust).`);
  return p as T;
}

/**
 * Attaches a screenshot to the report. Full-page by default; set EVIDENCE=viewport for quicker runs that only
 * capture the visible part of the page.
 */
export async function evidence(page: Page, testInfo: TestInfo, label: string): Promise<void> {
  const file = testInfo.outputPath(`${label.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase()}.png`);
  await page.screenshot({ path: file, fullPage: process.env.EVIDENCE !== 'viewport' });
  await testInfo.attach(label, { path: file, contentType: 'image/png' });
}

/**
 * Call just before an action that creates something in the portal (an agent, a group, an invitation, an account).
 * If this run already did it (an earlier attempt of the same test, or an earlier run continued with the same
 * LSTRUST_RUN_ID), doing it again would only be refused as a duplicate and hide the real problem, so the test stops
 * here with a message that says so.
 */
export function onlyOncePerRun(testInfo: TestInfo, key: string, what: string): void {
  if (readRunState()[key] === undefined) return;
  const by = testInfo.retry ? 'by an earlier attempt of this test' : `by an earlier run with LSTRUST_RUN_ID=${runId()}`;
  throw new Error(`${what} was already done in this run (${by}). Doing it again would create a duplicate, so this attempt stops here. The cause is the error of the first attempt.`);
}

export function requireFromRun(testInfo: TestInfo, key: string, what: string): any {
  const value = readRunState()[key];
  if (value === undefined || value === null || value === '') {
    testInfo.skip(true, `Blocked: ${what} was not completed earlier in this run.`);
  }
  return value;
}

/** Email of the user signed in by signIn() in this scenario (used to drop their saved session on Log Out). */
let signedInAs: string | undefined;

/**
 * Signs the user in. A session saved earlier in this run and feature is re-used when it still opens the portal;
 * otherwise the user signs in through the login page and the new session is saved for the next scenarios.
 */
export async function signIn(page: Page, user: { email: string; password: string }): Promise<void> {
  const shell = pageObject<PortalShell>('Portal Shell');
  if (await shell.userMenu.isVisible().catch(() => false)) await shell.clearSession();
  signedInAs = user.email;
  await pageObject<WelcomeModal>('Welcome Modal').closeWhenItAppears();

  if (await restoreSession(page, user.email)) {
    await page.goto('/');
    if (await shell.userMenu.waitFor({ timeout: 15000 }).then(() => true, () => false)) return;
    await shell.clearSession();
    forgetSession(user.email);
  }

  const login = pageObject<LsTrustLoginPage>('LS Trust Login Page');
  await login.open();
  await login.signIn(user);
  await expect(login.signInButton, `Sign-in for ${user.email} did not complete`).toBeHidden({ timeout: 60000 });
  try {
    await shell.userMenu.waitFor({ timeout: 30000 });
  } catch {
    await page.reload();
  }
  await expect(shell.userMenu, 'Portal header after sign-in').toBeVisible({ timeout: 60000 });
  await saveSession(page, user.email);
}

export async function signInCreatedUser(page: Page, email: string): Promise<void> {
  await signIn(page, { email, password: newAccountPassword() });
  await pageObject<WelcomeModal>('Welcome Modal').dismissIfShown();
}

Given('the {string} test data is loaded', async ({}, setName: string) => {
  scenario.data = loadDataSet(setName);
});

// Adds a second data set to the one loaded; the run state stays that of the first (the feature this one continues).
Given('the {string} test data is added', async ({}, setName: string) => {
  scenario.data = { ...scenario.data, ...readDataSet(setName) };
});

Given('the Portal Admin is signed in', async ({ page }) => {
  await signIn(page, portalAdmin());
  await expect(pageObject<PortalShell>('Portal Shell').userRole, 'Portal Admin role label').toHaveText('Admin');
});

When(/^the (?:Portal Admin|agent|Group Admin) signs out$/, async () => {
  await pageObject<PortalShell>('Portal Shell').signOut();
  // The saved copy of this session is dropped, so the next sign-in of this user is a real one.
  if (signedInAs) forgetSession(signedInAs);
});

Then('the page message {string} is shown', async ({ page, $testInfo }, message: string) => {
  const msg = page.getByTestId('errorMessage').filter({ hasText: message });
  await expect(msg, `Expected page message "${message}"`).toBeVisible();
  await evidence(page, $testInfo, `message - ${message.slice(0, 40)}`);
});

Then('the message {string} is shown', async ({ page, $testInfo }, message: string) => {
  await expect(page.getByText(message, { exact: true }).first(), `Expected message "${message}"`).toBeVisible();
  await evidence(page, $testInfo, `message - ${message.slice(0, 40)}`);
});

Then('the welcome modal shows these tips:', async ({ page, $testInfo }, table: DataTable) => {
  const modal = pageObject<WelcomeModal>('Welcome Modal');
  await expect(modal.modal, 'Welcome modal after first sign-in')
    .toBeVisible({ timeout: 60000 })
    .catch(async (e) => {
      throw await explainFailedWait(page, e);
    });
  await expect(modal.title).toHaveText('Welcome to the LS Trust Portal!');
  for (const row of table.hashes()) {
    await expect(modal.modal, `Welcome tip "${row.tip}"`).toContainText(row.tip);
  }
  await expect(modal.closeButton).toHaveText("GOT IT! LET'S GO!");
  await evidence(page, $testInfo, 'welcome modal');
});

When(/^the (?:Group Admin|agent) closes the welcome modal$/, async () => {
  const modal = pageObject<WelcomeModal>('Welcome Modal');
  await modal.closeButton.click();
  await expect(modal.modal).toBeHidden();
});
