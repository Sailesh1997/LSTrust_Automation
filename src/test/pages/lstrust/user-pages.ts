import { webPage } from '../../../main/web-page';
import { BasePage } from './base-page';

/** Manage Users (/manage-users): the list of portal users with its filters. */
@webPage
export class ManageUsersPage extends BasePage {
  readonly addUserButton = this.page.getByTestId('addUser');
  readonly filtersButton = this.page.getByRole('button', { name: 'Filters', exact: true });
  readonly nameFilter = this.page.locator('#name');
  readonly emailFilter = this.page.locator('#email');
  readonly roleFilter = this.reactSelect('filter_userRole');
  readonly statusFilter = this.reactSelect('filter_userStatus');
  readonly filterOptions = this.page.locator('[id*="-option-"]');
  readonly clearAllButton = this.page.getByRole('button', { name: 'Clear All', exact: true });
  readonly resultsCount = this.page.getByText(/Displaying\s.*\sresults|No results/).first();
  readonly userRows = this.page.getByTestId('tableCard').locator('tbody tr');
  readonly userNameLinks = this.page.getByTestId(/_userName_\d+$/);

  name(): string {
    return 'Manage Users Page';
  }
}

/** Add User (/manage-users/add-user). The form can take more than 30 seconds to load on DEV. */
@webPage
export class AddUserPage extends BasePage {
  readonly firstNameLabel = this.page.locator('label[for="firstName"]');
  readonly middleNameLabel = this.page.locator('label[for="middleName"]');
  readonly lastNameLabel = this.page.locator('label[for="lastName"]');
  readonly telephoneLabel = this.page.locator('label[for="telephone"]');
  readonly mobilePhoneLabel = this.page.locator('label[for="mobilePhone"]');
  readonly emailLabel = this.page.locator('label[for="addUserEmail"]');
  readonly titleLabel = this.page.locator('label[for="title"]');
  readonly userRoleLabel = this.page.locator('label[for="userRole"]');
  readonly firstNameRequired = this.requiredMarker('firstName');
  readonly middleNameRequired = this.requiredMarker('middleName');
  readonly lastNameRequired = this.requiredMarker('lastName');
  readonly telephoneRequired = this.requiredMarker('telephone');
  readonly mobilePhoneRequired = this.requiredMarker('mobilePhone');
  readonly emailRequired = this.requiredMarker('addUserEmail');
  readonly titleRequired = this.requiredMarker('title');
  readonly userRoleRequired = this.requiredMarker('userRole');
  readonly firstNameInput = this.page.locator('#firstName');
  readonly middleNameInput = this.page.locator('#middleName');
  readonly lastNameInput = this.page.locator('#lastName');
  readonly telephoneInput = this.page.locator('#telephone');
  readonly mobilePhoneInput = this.page.locator('#mobilePhone');
  readonly emailInput = this.page.locator('#addUserEmail');
  readonly titleInput = this.page.locator('#title');
  readonly userRoleSelect = this.page.locator('#userRole');
  readonly userRoleValue = this.page.locator('input[name="userRole"]');
  readonly userRoleOptions = this.page.locator('[id*="-option-"]');
  readonly firstNameError = this.fieldError('firstName');
  readonly lastNameError = this.fieldError('lastName');
  readonly telephoneError = this.fieldError('telephone');
  readonly mobilePhoneError = this.fieldError('mobilePhone');
  readonly emailError = this.fieldError('addUserEmail');
  readonly userRoleError = this.fieldError('userRole');
  readonly saveButton = this.page.getByRole('button', { name: 'Save', exact: true });
  readonly cancelButton = this.page.getByRole('button', { name: 'Cancel', exact: true });
  readonly pageMessageText = this.page.getByTestId('errorMessage');
  readonly warningDialog = this.page.getByRole('dialog');
  readonly warningCancelButton = this.warningDialog.getByRole('button', { name: 'Cancel', exact: true });
  readonly warningYesButton = this.warningDialog.getByRole('button', { name: 'Yes', exact: true });

  name(): string {
    return 'Add User Page';
  }
}

/** View User (/view-user/<id>). */
@webPage
export class ViewUserPage extends BasePage {
  readonly editButton = this.page.getByTestId('editUser');
  readonly terminateUserButton = this.page.getByTestId('terminateUser');
  readonly setTempPasswordButton = this.page.getByRole('button', { name: 'Set Temp Password', exact: true });
  readonly resendInvitationButton = this.page.getByRole('button', { name: 'Resend Invitation', exact: true });
  readonly reinstateUserButton = this.page.getByRole('button', { name: 'Reinstate User', exact: true });
  readonly fullName = this.page.getByTestId('name');
  readonly role = this.page.getByTestId('role');
  /** Status in the details; the header chip has the same data-cy. */
  readonly status = this.page.getByTestId('status').last();
  readonly headerStatus = this.page.getByTestId('status').first();
  readonly email = this.page.getByTestId('emailId');
  readonly phone = this.page.getByTestId('phone');
  readonly mobilePhone = this.page.getByTestId('mobilePhone');
  readonly jobTitle = this.page.getByTestId('title');

  name(): string {
    return 'View User Page';
  }
}

/** Edit User (/view-user/edit/<id>). */
@webPage
export class EditUserPage extends BasePage {
  readonly firstNameInput = this.page.locator('#firstName');
  readonly lastNameInput = this.page.locator('#lastName');
  readonly telephoneInput = this.page.locator('#telephone');
  readonly mobilePhoneInput = this.page.locator('#mobilePhone');
  readonly emailInput = this.page.locator('#emailId');
  readonly titleInput = this.page.locator('#title');
  readonly userRoleValue = this.page.locator('input[name="userRole"]');
  readonly saveButton = this.page.getByRole('button', { name: 'Save', exact: true });
  /** Edit User messages have no errorAt_ marker. */
  readonly firstNameError = this.page.locator('xpath=//*[@id="firstName"]/ancestor::*[.//label][1]//div[not(*)][normalize-space()][not(ancestor::label)]').last();

  name(): string {
    return 'Edit User Page';
  }
}

/** Terminate User and Reinstate User: a date, a reason and an optional document. */
@webPage
export class UserAccessPage extends BasePage {
  readonly terminationDate = this.page.getByTestId('userAccessTerminationDate').locator('input').or(this.page.getByPlaceholder('MM/DD/YYYY')).first();
  readonly terminationReasonInput = this.page.getByTestId('terminationReason');
  readonly terminationReasonRequired = this.page.locator('label').filter({ hasText: 'User Access Termination Reason' }).locator('[data-required="*"]');
  readonly reinstatementDate = this.page.locator('input[data-cy="reinstatementDate"], input[name="reinstatementDate"], [data-cy="reinstatementDate"] input').first();
  readonly reinstatementReasonInput = this.page.getByTestId('reinstatementReason');
  readonly supportedFileTypes = this.page.getByText('Supported file types: .jpg, .jpeg, .png, .pdf', { exact: true });
  readonly browseFileButton = this.page.getByRole('button', { name: /Browse for a file/ });
  readonly cancelButton = this.page.getByRole('button', { name: 'Cancel', exact: true });
  readonly terminateUserButton = this.page.getByRole('button', { name: 'Terminate User', exact: true });
  readonly reinstateUserButton = this.page.getByRole('button', { name: 'Reinstate User', exact: true });
  readonly confirmDialog = this.page.locator('.ReactModal__Content');
  readonly confirmYesButton = this.page.getByTestId('modalOnSubmit');
  readonly confirmCancelButton = this.page.getByTestId('modalOnClose');

  name(): string {
    return 'User Access Page';
  }
}

/** Markers of admin pages, to check that a user without access does not get them. */
@webPage
export class AdminOnlyAreas extends BasePage {
  readonly addUserButton = this.page.getByTestId('addUser');
  readonly addUserEmailInput = this.page.locator('#addUserEmail');
  readonly addAgentButton = this.page.getByRole('button', { name: 'Add Agent', exact: true });
  readonly addProviderButton = this.page.getByTestId('addProvider');
  readonly createProposalButton = this.page.getByRole('button', { name: /Create Proposal/ });

  name(): string {
    return 'Admin Only Areas';
  }
}

/** Change Password (/user-profile/change-password), opened from the user menu. */
@webPage
export class ChangePasswordPage extends BasePage {
  readonly currentPasswordLabel = this.page.getByText('Current Password', { exact: true }).first();
  readonly newPasswordLabel = this.page.getByText('New Password', { exact: true }).first();
  readonly confirmPasswordLabel = this.page.getByText('Confirm Password', { exact: true }).first();
  readonly currentPasswordInput = this.page.locator('input[name="currentPassword"]');
  readonly newPasswordInput = this.page.locator('input[name="newPassword"]');
  readonly confirmPasswordInput = this.page.locator('input[name="confirmPassword"]');
  readonly confirmPasswordError = this.page.getByTestId('errorAt_confirmPassword');
  readonly saveButton = this.page.getByRole('button', { name: 'Save', exact: true });
  readonly cancelButton = this.page.getByRole('button', { name: 'Cancel', exact: true });
  readonly strength = this.page.getByText('Strength', { exact: true }).locator('xpath=following-sibling::*[1]');
  readonly passwordRequirements = this.page.getByText('Password Requirements', { exact: true });
  /** An unmet requirement shows an empty circle, a met one a tick. */
  readonly lengthRuleUnmet = this.requirement('At least 8 characters').locator('circle');
  readonly uppercaseRuleUnmet = this.requirement('Contains an uppercase letter').locator('circle');
  readonly numberRuleUnmet = this.requirement('Contains a number').locator('circle');
  readonly specialCharacterRuleUnmet = this.requirement('Contains a special character').locator('circle');
  readonly pageMessageText = this.page.getByTestId('errorMessage');
  readonly warningDialog = this.page.getByRole('dialog');
  readonly warningCancelButton = this.warningDialog.getByRole('button', { name: 'Cancel', exact: true });
  readonly warningYesButton = this.warningDialog.getByRole('button', { name: 'Yes', exact: true });

  name(): string {
    return 'Change Password Page';
  }

  private requirement(text: string) {
    return this.page.getByText(text, { exact: true }).locator('xpath=..');
  }
}
