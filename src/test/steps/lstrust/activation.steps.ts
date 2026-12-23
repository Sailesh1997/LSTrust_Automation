import { test } from '../../../main/fixtures';
import { expect } from '@playwright/test';
import { createBdd, DataTable } from 'playwright-bdd';
import { AccountActivationPage } from '../../pages/lstrust/auth-pages';
import { newAccountPassword } from '../../support/lstrust/credentials';
import { existingCodes, waitForMessage, waitForOneTimeCode } from '../../support/lstrust/mailbox';
import { readRunState, saveRunState } from '../../support/lstrust/test-data';
import { evidence, pageObject, requireFromRun } from './common.steps';
import { explainFailedWait } from '../../support/lstrust/dev-network';

const { When, Then } = createBdd(test);

type Role = 'Group Admin' | 'agent' | 'second agent';
const INVITATION: Record<Role, { emailKey: string; sentKey: string; subject: string; link: RegExp; activatedKey: string }> = {
  'Group Admin': { emailKey: 'gaEmail', sentKey: 'groupCreatedAt', subject: "It's Time: Set Up Your Group Account Now", link: /\/account-invitation\?/, activatedKey: 'gaActivated' },
  agent: { emailKey: 'agentEmail', sentKey: 'agentCreatedAt', subject: "It's Time To Onboard: Start Now", link: /\/onboarding-invitation\?/, activatedKey: 'agentActivated' },
  'second agent': { emailKey: 'secondAgentEmail', sentKey: 'secondAgentInvitedAt', subject: "It's Time To Onboard: Start Now", link: /\/onboarding-invitation\?/, activatedKey: 'secondAgentActivated' },
};

const activation: { role?: Role; email?: string; codeRequestedAt?: Date; oldCodes?: string[] } = {};

When(/^the (Group Admin|agent|second agent) opens the invitation link and requests a verification code$/, async ({ page, $testInfo }, role: Role) => {
  const cfg = INVITATION[role];
  const email = requireFromRun($testInfo, cfg.emailKey, `The ${role} invitation`);
  const sentAt = new Date(requireFromRun($testInfo, cfg.sentKey, `The ${role} invitation`));
  // Invite link works once, so a retry can't activate again
  if (readRunState()[cfg.activatedKey]) {
    throw new Error(`The ${role} account was already activated by an earlier attempt of this test, so the invitation link cannot be used again. The real cause is the error of the first attempt.`);
  }
  const mail = await waitForMessage(email, cfg.subject, sentAt);
  const link = mail.links.find((l) => cfg.link.test(l));
  expect(link, `Invitation email "${cfg.subject}" has an activation link`).toBeTruthy();
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  await page.goto(link!);
  await expect(act.sendCodeButton, 'Verify Email page offers Send Verification Code')
    .toBeVisible({ timeout: 60000 })
    .catch(async (e) => {
      throw await explainFailedWait(page, e);
    });
  await expect(act.sendCodeButton).toBeEnabled();
  activation.role = role;
  activation.email = email;
  activation.codeRequestedAt = new Date();
  // Older codes are invalid once a new one is sent
  activation.oldCodes = await existingCodes(email, activation.codeRequestedAt);
  await act.sendCodeButton.click();
  await expect(page).toHaveURL(/\/verification-code/, { timeout: 60000 });
});

Then('the verification code page is displayed', async ({ page, $testInfo }) => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  await expect(act.codeHeading).toBeVisible();
  await expect(act.codeSentText).toBeVisible();
  await expect(act.codeBoxes, 'Six code boxes').toHaveCount(6);
  await expect(act.verifyCodeButton).toBeEnabled();
  await expect(act.resendCodeLink).toBeVisible();
  await expect(act.codeExpiryText).toBeVisible();
  await evidence(page, $testInfo, 'verification code page');
});

When(/^the (?:Group Admin|agent) enters the verification code "(\d{6})"$/, async ({}, code: string) => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  await act.enterCode(code);
  await act.verifyCodeButton.click();
});

Then('the code is rejected with a clear message and the verification code page stays open', async ({ page, $testInfo }) => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  await expect(act.codeUserFriendlyError.or(act.codeTechnicalError).first(), 'A message after a wrong code').toBeVisible();
  await evidence(page, $testInfo, 'wrong verification code');
  await expect(page, 'Wrong code keeps the user on the code page').toHaveURL(/\/verification-code/);
  await expect(act.passwordHeading).toBeHidden();
  await expect(act.codeTechnicalError, 'The message must be readable for the user, not a raw backend error').toHaveCount(0);
  await expect(act.codeUserFriendlyError.first(), 'A user-facing message such as "Invalid verification code"').toBeVisible();
});

When(/^the (?:Group Admin|agent|second agent) enters the verification code from the email$/, async ({ page }) => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  const code = await waitForOneTimeCode(activation.email!, activation.codeRequestedAt!, activation.oldCodes);
  await act.enterCode(code);
  await act.verifyCodeButton.click();
  await expect(page, 'Correct code opens Create Your Password')
    .toHaveURL(/\/change-password/, { timeout: 60000 })
    .catch(async (e) => {
      throw await explainFailedWait(page, e);
    });
  await expect(act.passwordHeading).toBeVisible();
});

Then('the Create Your Password page lists the password rules:', async ({ page, $testInfo }, table: DataTable) => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  await expect(act.passwordIntro).toBeVisible();
  await expect(act.newPasswordInput).toBeVisible();
  await expect(act.confirmPasswordInput).toBeVisible();
  for (const row of table.hashes()) await expect(act.passwordRule(row.rule), `Password rule "${row.rule}"`).toBeVisible();
  await expect(act.passwordSubmitButton, 'Submit is disabled before a password is entered').toBeDisabled();
  await evidence(page, $testInfo, 'create your password');
});

When(/^the (?:Group Admin|agent) enters the weak password "([^"]+)"$/, async ({}, weak: string) => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  await act.newPasswordInput.fill(weak);
});

Then('the password is rated {string} and Submit stays disabled', async ({}, rating: string) => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  await expect(act.passwordStrength).toHaveText(rating);
  await expect(act.passwordSubmitButton).toBeDisabled();
});

When(/^the (?:Group Admin|agent) enters a strong password with a different confirmation$/, async () => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  const pw = newAccountPassword();
  await act.enterPasswords(pw, `${pw}x`);
});

Then('the message {string} is shown and Submit stays disabled', async ({}, message: string) => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  await expect(act.passwordMismatchError).toHaveText(message);
  await expect(act.passwordSubmitButton).toBeDisabled();
});

When(/^the (?:Group Admin|agent) enters the new account password in both fields$/, async () => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  const pw = newAccountPassword();
  await act.enterPasswords(pw, pw);
});

Then('the password is rated {string} and Submit is enabled', async ({ page, $testInfo }, rating: string) => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  await expect(act.passwordStrength).toHaveText(rating);
  await expect(act.passwordMismatchError).toBeHidden();
  await expect(act.passwordSubmitButton).toBeEnabled();
  await evidence(page, $testInfo, 'strong password accepted');
});

When(/^the (?:Group Admin|agent) submits the password$/, async ({ page }) => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  await act.passwordSubmitButton.click();
  await expect(act.passwordHeading).toBeHidden({ timeout: 90000 });
  saveRunState({ [INVITATION[activation.role!].activatedKey]: true }, { userStatusChanged: true });
});

When(/^the (?:agent|second agent) sets the new account password$/, async ({ page }) => {
  const act = pageObject<AccountActivationPage>('Account Activation Page');
  const pw = newAccountPassword();
  await act.enterPasswords(pw, pw);
  await expect(act.passwordSubmitButton).toBeEnabled();
  await act.passwordSubmitButton.click();
  await expect(act.passwordHeading).toBeHidden({ timeout: 90000 });
  saveRunState({ [INVITATION[activation.role ?? 'agent'].activatedKey]: true }, { userStatusChanged: true });
});
