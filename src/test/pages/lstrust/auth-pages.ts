import { Locator, Page } from '@playwright/test';
import { webPage } from '../../../main/web-page';
import { BasePage } from './base-page';
import { enterSecret } from '../../support/lstrust/secret-input';
import { Credential } from '../../support/lstrust/credentials';

@webPage
export class LsTrustLoginPage extends BasePage {
  readonly emailInput = this.page.getByLabel('Email', { exact: true });
  readonly passwordInput = this.page.getByLabel('Password', { exact: true });
  readonly signInButton = this.page.getByRole('button', { name: 'Sign In', exact: true });
  readonly signInError = this.page.getByTestId('errorMessage');

  name(): string {
    return 'LS Trust Login Page';
  }

  /** Opens the portal sign-in page, or an agent's branded one when their website suffix is given. */
  async open(suffix?: string): Promise<void> {
    await this.page.goto(suffix ? `/${suffix}/login` : '/login');
    await this.emailInput.waitFor();
  }

  async signIn(user: Credential): Promise<void> {
    await this.emailInput.fill(user.email);
    await enterSecret(this.page, '#password', user.password);
    await this.signInButton.click();
  }
}

@webPage
export class PortalShell extends BasePage {
  readonly userRole = this.page.getByTestId('userRole');
  readonly userMenu = this.page.getByTestId('avatarMenuTrigger');
  readonly logOutMenuItem = this.page.getByRole('menuitem', { name: 'Log Out', exact: true });
  readonly agencyName = this.page.getByTestId('agencyName');
  readonly sideMenu = this.page.getByRole('list').filter({ has: this.page.getByTestId('myUserProfile') });
  readonly header = this.page.getByRole('banner');

  name(): string {
    return 'Portal Shell';
  }

  menuLink(item: string): Locator {
    return this.sideMenu.getByRole('link', { name: item, exact: true });
  }

  pageTitle(title: string): Locator {
    // The header holds the title twice (one copy for small screens), so only the visible one is checked.
    return this.header.getByText(title, { exact: true }).filter({ visible: true }).first();
  }

  /** Signs out through the user menu (Log Out), then clears the browser session. */
  async signOut(): Promise<void> {
    if (await this.userMenu.isVisible().catch(() => false)) {
      await this.userMenu.click();
      await this.logOutMenuItem.click();
      await this.page.waitForURL(/\/login/, { timeout: 30000 }).catch(() => undefined);
    }
    await this.clearSession();
  }

  /** Forgets the session in this browser only (no Log Out call), so a saved copy of it stays usable. */
  async clearSession(): Promise<void> {
    await this.page.context().clearCookies();
    await this.page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    }).catch(() => undefined);
  }
}

@webPage
export class AccountActivationPage extends BasePage {
  readonly sendCodeButton = this.page.getByRole('button', { name: /^Send (Verification )?Code$/ });
  readonly codeHeading = this.page.getByText('Enter verification Code', { exact: true });
  readonly codeSentText = this.page.getByText('We sent a 6-digit code to email', { exact: true });
  readonly codeBoxes = this.page.getByRole('textbox');
  readonly verifyCodeButton = this.page.getByRole('button', { name: 'Verify Code', exact: true });
  readonly resendCodeLink = this.page.getByText('Resend Code', { exact: true });
  readonly codeExpiryText = this.page.getByText(/^Code expires in \d{2}:\d{2}$/);
  readonly codeUserFriendlyError = this.page.getByText(/invalid|incorrect|expired|does not match|try again/i);
  readonly codeTechnicalError = this.page.getByText(/GraphQL error|BACKEND_EXCEPTION|traceId/);
  readonly passwordHeading = this.page.getByText('Create Your Password', { exact: true });
  readonly passwordIntro = this.page.getByText('Choose a strong password to secure your L&S Trust account.', { exact: true });
  readonly newPasswordInput = this.page.getByTestId('password');
  readonly confirmPasswordInput = this.page.getByTestId('verifiedPassword');
  readonly passwordSubmitButton = this.page.getByTestId('changePasswordSubmit');
  readonly passwordMismatchError = this.page.getByTestId('errorAt_verifiedPassword');
  readonly passwordStrength = this.page.getByText(/^(Too weak|Weak|Medium|Good|Strong)$/);

  name(): string {
    return 'Account Activation Page';
  }

  passwordRule(text: string) {
    return this.page.getByText(text, { exact: true });
  }

  async enterCode(code: string): Promise<void> {
    const boxes = this.codeBoxes;
    for (let i = 0; i < code.length; i++) await boxes.nth(i).fill(code[i]);
  }

  async enterPasswords(newPassword: string, confirmPassword: string): Promise<void> {
    await enterSecret(this.page, '[data-cy="password"]', newPassword);
    await enterSecret(this.page, '[data-cy="verifiedPassword"]', confirmPassword);
  }
}

const handled = new WeakSet<Page>();

@webPage
export class WelcomeModal extends BasePage {
  readonly modal = this.page.getByTestId('welcomeModal');
  readonly title = this.page.getByTestId('welcomeModalTitle');
  readonly tips = this.page.getByTestId('welcomeModalTip');
  readonly closeButton = this.page.getByTestId('welcomeModalOnClose');

  name(): string {
    return 'Welcome Modal';
  }

  /** Closes the modal if it is open now. Use closeWhenItAppears() for a modal that may open later. */
  async dismissIfShown(): Promise<void> {
    if (!(await this.closeButton.isVisible().catch(() => false))) return;
    await this.closeButton.click();
    await this.modal.waitFor({ state: 'hidden' });
  }

  /**
   * The modal can open a moment after a page loads and then covers the page. From now on, Playwright closes it
   * automatically whenever it is in the way of a click or fill on this page, without a fixed wait.
   */
  async closeWhenItAppears(): Promise<void> {
    if (handled.has(this.page)) return;
    handled.add(this.page);
    await this.page.addLocatorHandler(this.closeButton, async () => {
      await this.closeButton.click();
    });
  }
}

export function pageOf<T extends BasePage>(Cls: new (p: Page) => T, page: Page): T {
  return new Cls(page);
}

@webPage
export class DashboardPage extends BasePage {
  readonly search = this.page.getByTestId('subscriberSearchBox');
  readonly myActivities = this.page.getByTestId('myActivities');
  readonly myWorkList = this.page.getByTestId('myWorkList');

  name(): string {
    return 'Dashboard Page';
  }

  /** A summary tile such as "Active Groups", found by its label. */
  tile(label: string): Locator {
    return this.page.locator('[data-cy^="statTile_"]').filter({ hasText: label });
  }
}

@webPage
export class UserProfilePage extends BasePage {
  readonly fullName = this.page.getByTestId('name');
  readonly role = this.page.getByTestId('role');
  /** Status chip; its text is lower case ("active") and shown capitalised. */
  readonly status = this.page.getByTestId('status').first();
  readonly email = this.page.getByTestId('emailId');
  readonly phone = this.page.getByTestId('phone');
  readonly mobilePhone = this.page.getByTestId('mobilePhone');
  readonly jobTitle = this.page.getByTestId('title');
  readonly affiliation = this.page.getByTestId('userAffiliation');
  readonly editButton = this.page.getByTestId('editUser');

  name(): string {
    return 'User Profile Page';
  }
}
