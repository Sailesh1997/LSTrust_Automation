import { Locator } from '@playwright/test';
import { webPage } from '../../../main/web-page';
import { BasePage } from './base-page';

@webPage
export class LsTrustLoginPage extends BasePage {
  readonly emailInput = this.page.getByLabel('Email', { exact: true });
  readonly passwordInput = this.page.getByLabel('Password', { exact: true });
  readonly signInButton = this.page.getByRole('button', { name: 'Sign In', exact: true });
  readonly signInError = this.page.getByTestId('errorMessage');
  readonly emailError = this.fieldError('email');
  readonly passwordError = this.fieldError('password');
  readonly signedInMarker = this.page.getByTestId('avatarMenuTrigger');
  readonly welcomeDialogCloseButton = this.page.getByTestId('welcomeModalOnClose');
  readonly passwordEyeButton = this.page.locator('#password').locator('xpath=..').getByRole('button');
  readonly forgotPasswordLink = this.page.getByRole('link', { name: 'Forgot Password?', exact: true });
  readonly termsLink = this.page.getByRole('link', { name: 'T&C', exact: true });
  readonly privacyPolicyLink = this.page.getByRole('link', { name: 'Privacy Policy', exact: true });

  name(): string {
    return 'LS Trust Login Page';
  }

}

/** Forgot Password (/forgot-password), then the reset code (/verification-code) and the new password (/password-reset). */
@webPage
export class ForgotPasswordPage extends BasePage {
  readonly emailInput = this.page.locator('input[name="username"]');
  readonly emailError = this.fieldError('email');
  readonly backButton = this.page.getByRole('button', { name: 'Back', exact: true });
  readonly sendResetCodeButton = this.page.getByRole('button', { name: 'Send Reset Code', exact: true });
  readonly signInButton = this.page.getByRole('button', { name: 'Sign In', exact: true });
  readonly codeBoxes = this.page.getByRole('textbox');
  readonly verifyCodeButton = this.page.getByRole('button', { name: 'Verify Code', exact: true });
  readonly resendCodeText = this.page.getByText('Resend Code', { exact: true }).first();
  readonly codePageText = this.page.getByText(/^We sent a temporary 6-digit code to /);
  readonly resendCountdown = this.page.getByText(/^Resend in \d{2}:\d{2}$/);
  readonly backToSignInButton = this.page.getByRole('button', { name: 'Back to Sign In', exact: true });
  readonly newPasswordInput = this.page.locator('input[name="newPassword"]');
  readonly confirmPasswordInput = this.page.locator('input[name="confirmPassword"]');
  readonly resetPasswordButton = this.page.getByRole('button', { name: 'Reset Password', exact: true });
  readonly pageMessageText = this.page.getByTestId('errorMessage');

  name(): string {
    return 'Forgot Password Page';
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
  readonly menuLinks = this.sideMenu.getByRole('link');
  readonly dashboardMenuLink = this.menuLink('Dashboard');
  readonly groupsMenuLink = this.menuLink('Groups');
  readonly proposalsMenuLink = this.menuLink('Proposals');
  readonly consumersMenuLink = this.menuLink('Consumers');
  readonly producersMenuLink = this.menuLink('Producers');
  readonly providersMenuLink = this.menuLink('Providers');
  readonly billingMenuLink = this.menuLink('Billing');
  readonly claimsMenuLink = this.menuLink('Claims');
  readonly usersMenuLink = this.menuLink('Users');
  readonly myAgencyMenuLink = this.menuLink('My Agency');
  readonly invitedAgenciesMenuLink = this.menuLink('Invited Agencies');
  readonly agentDetailsMenuLink = this.menuLink('Agent Details');
  readonly myUserProfileMenuLink = this.menuLink('My User Profile');
  readonly contactUsMenuLink = this.menuLink('Contact Us');
  readonly myAccountMenuLink = this.menuLink('My Account');
  readonly commissionsMenuLink = this.menuLink('Commissions');
  readonly userMenuPanel = this.page.getByRole('menu');
  readonly changePasswordMenuItem = this.page.getByRole('menuitem', { name: 'Change Password', exact: true });

  name(): string {
    return 'Portal Shell';
  }

  menuLink(item: string): Locator {
    return this.sideMenu.getByRole('link', { name: item, exact: true });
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
  readonly wrongCodeMessage = this.page.getByText(/invalid|incorrect|expired|does not match|try again/i).first();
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

}

@webPage
export class WelcomeModal extends BasePage {
  readonly modal = this.page.getByTestId('welcomeModal');
  readonly title = this.page.getByTestId('welcomeModalTitle');
  readonly tips = this.page.getByTestId('welcomeModalTip');
  readonly closeButton = this.page.getByTestId('welcomeModalOnClose');

  name(): string {
    return 'Welcome Modal';
  }

}

@webPage
export class DashboardPage extends BasePage {
  readonly search = this.page.getByTestId('subscriberSearchBox');
  readonly myActivities = this.page.getByTestId('myActivities');
  readonly myWorkList = this.page.getByTestId('myWorkList');
  readonly activeGroupsTile = this.tile('Active Groups');
  readonly activeConsumersTile = this.tile('Active Consumers');
  readonly activeAgentsTile = this.tile('Active Agents');
  readonly activeGroupsCount = this.tile('Active Groups').getByRole('button').first();
  readonly activeConsumersCount = this.tile('Active Consumers').getByRole('button').first();
  readonly activeAgentsCount = this.tile('Active Agents').getByRole('button').first();
  readonly addGroupButton = this.page.getByRole('button', { name: 'Add Group', exact: true });
  readonly addConsumerButton = this.page.getByRole('button', { name: 'Add Consumer', exact: true });
  readonly addProducerButton = this.page.getByRole('button', { name: 'Add Producer', exact: true });
  readonly greeting = this.page.getByText(/^Hello, .+!$/);
  readonly searchInput = this.page.getByRole('textbox', { name: 'Person Search', exact: true });
  readonly searchHint = this.page.getByTestId('subscriberSearchHint');
  readonly searchResults = this.page.getByRole('heading', { name: 'Subscriber Search', exact: true }).locator('xpath=../..');
  readonly subscriberNames = this.searchResults.locator('tbody tr td:nth-child(1)');
  readonly subscriberTypes = this.searchResults.locator('tbody tr td:nth-child(2)');
  readonly subscriberLinks = this.searchResults.locator('tbody tr').getByRole('link');
  readonly noRecordsMessage = this.page.getByText(/there are no records matching your search criteria/);
  /** The work list dropdown; its data-cy differs for the Portal Admin and the agent. */
  readonly workList = this.myWorkList.locator('[data-select]').first();
  readonly workListOptions = this.page.locator('[id*="-option-"]');
  readonly workListColumns = this.myWorkList.locator('thead');
  readonly enrollmentLinkCard = this.page.locator('div')
    .filter({ has: this.page.getByText('Individual Enrollment Link', { exact: true }) })
    .filter({ has: this.page.getByRole('button', { name: 'Copy Link' }) }).last();
  readonly copyLinkButton = this.enrollmentLinkCard.getByRole('button', { name: 'Copy Link' });

  name(): string {
    return 'Dashboard Page';
  }

  /** A summary tile such as "Active Groups", found by its label. */
  tile(label: string): Locator {
    return this.page.locator('[data-cy^="statTile_"]').filter({ hasText: label });
  }
}

/** Any list page with "Displaying 1 - 10 of N results", e.g. the list a dashboard tile opens. */
@webPage
export class ResultsListPage extends BasePage {
  readonly resultsCount = this.page.getByText(/Displaying\s.*\sresults/).first();
  readonly tableRows = this.page.locator('tbody tr');
  readonly noRecordsMessage = this.page.getByText(/there are no records matching your search criteria/);

  name(): string {
    return 'Results List Page';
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

