import { webPage } from '../../../main/web-page';
import { BasePage } from './base-page';

@webPage
export class AddGroupPage extends BasePage {
  readonly pageTitle = this.page.getByText('Add New Employer Group', { exact: true }).filter({ visible: true }).last();
  readonly pageDescription = this.page.getByText('Enter agent, agency, and effective date details to begin onboarding this employer group.', { exact: true });
  readonly traditionalCategory = this.page.getByRole('radio', { name: 'Traditional', exact: true });
  readonly hybridCategory = this.page.getByRole('radio', { name: 'Hybrid', exact: true });
  readonly agentSelect = this.reactSelect('agent');
  readonly agencyInput = this.page.getByLabel('Agency', { exact: true });
  readonly effectiveDateInput = this.page.getByPlaceholder(/^MM[-/]DD[-/]YYYY$/);
  readonly groupInformationSection = this.page.getByTestId('groupInformationSection');
  readonly groupNameInput = this.page.getByLabel('Group Name', { exact: true });
  readonly eligibleMemberCountInput = this.page.getByLabel('Eligible Member Count', { exact: true });
  readonly address1Input = this.page.getByPlaceholder('Address 1', { exact: true });
  readonly address2Input = this.page.getByLabel('Address 2', { exact: true });
  readonly cityInput = this.page.getByLabel('City', { exact: true });
  readonly stateSelect = this.reactSelect('state');
  readonly zipCodeInput = this.page.getByLabel('Zip Code', { exact: true });
  readonly groupAdminInfoSection = this.page.getByTestId('groupAdminInfoSection');
  readonly groupAdminFirstNameInput = this.page.getByLabel('Group Admin First Name', { exact: true });
  readonly groupAdminMiddleNameInput = this.page.getByLabel('Group Admin Middle Name', { exact: true });
  readonly groupAdminLastNameInput = this.page.getByLabel('Group Admin Last Name (include suffix, if applicable)', { exact: true });
  readonly groupAdminTitleInput = this.page.getByLabel('Group Admin Title', { exact: true });
  readonly groupAdminEmailInput = this.page.getByLabel('Group Admin Email', { exact: true });
  readonly groupAdminPhoneInput = this.page.getByLabel('Group Admin Phone', { exact: true });
  readonly productsCarriersSection = this.page.getByTestId('productsCarriersSection');
  readonly sendToGroupButton = this.page.getByRole('button', { name: 'Send to Group', exact: true });
  readonly startGroupSetUpButton = this.page.getByRole('button', { name: 'Start Group Set-Up', exact: true });
  readonly groupCategoryLabel = this.page.getByText('Group Category', { exact: true });
  readonly agentSearchInput = this.agentSelect.locator('input[type="text"]');
  readonly agentOptions = this.page.getByTestId(/^dropdownValue_/);
  readonly noOptionsMessage = this.page.getByText(/no options/i);
  readonly fieldErrors = this.page.getByTestId(/^errorAt_/);
  // Required markers (*) by field id
  readonly agentRequiredMarker = this.requiredMarker('agent');
  readonly agencyRequiredMarker = this.requiredMarker('agency');
  readonly effectiveDateRequiredMarker = this.requiredMarker('requestedEffectiveDate');
  readonly groupNameRequiredMarker = this.requiredMarker('companyName');
  readonly eligibleMemberCountRequiredMarker = this.requiredMarker('groupSize');
  readonly address1RequiredMarker = this.requiredMarker('address1');
  readonly address2RequiredMarker = this.requiredMarker('address2');
  readonly cityRequiredMarker = this.requiredMarker('city');
  readonly stateRequiredMarker = this.requiredMarker('state');
  readonly zipCodeRequiredMarker = this.requiredMarker('zipCode');
  readonly groupAdminFirstNameRequiredMarker = this.requiredMarker('groupAdminFirstName');
  readonly groupAdminMiddleNameRequiredMarker = this.requiredMarker('groupAdminMiddleName');
  readonly groupAdminLastNameRequiredMarker = this.requiredMarker('groupAdminLastName');
  readonly groupAdminTitleRequiredMarker = this.requiredMarker('groupAdminTitle');
  readonly groupAdminEmailRequiredMarker = this.requiredMarker('groupAdminEmail');
  readonly groupAdminPhoneRequiredMarker = this.requiredMarker('groupAdminPhone');
  // Messages under the fields
  readonly agentError = this.fieldError('agent');
  readonly agencyError = this.fieldError('agency');
  readonly effectiveDateError = this.fieldError('requestedEffectiveDate');
  readonly groupNameError = this.fieldError('companyName');
  readonly eligibleMemberCountError = this.fieldError('groupSize');
  readonly cityError = this.fieldError('city');
  readonly zipCodeError = this.fieldError('zipCode');
  readonly groupAdminFirstNameError = this.fieldError('groupAdminFirstName');
  readonly groupAdminLastNameError = this.fieldError('groupAdminLastName');
  readonly groupAdminEmailError = this.fieldError('groupAdminEmail');
  readonly groupAdminPhoneError = this.fieldError('groupAdminPhone');

  name(): string {
    return 'Add Group Page';
  }

}

/** Portal Admin: Groups lists (/groups/manage-accounts). */
@webPage
export class GroupListsPage extends BasePage {
  readonly filtersButton = this.page.getByRole('button', { name: 'Filters', exact: true });
  readonly accountNameFilter = this.page.locator('#accountName');
  readonly table = this.page.getByTestId('tableCard');
  readonly tableRows = this.table.locator('tbody tr');
  readonly resultsCount = this.page.getByText(/Displaying\s.*\sresults/).first();
  readonly listSelector = this.page.getByText('Group Accounts', { exact: true }).first();
  readonly listOptions = this.page.locator('[id*="-option-"]');

  name(): string {
    return 'Group Lists Page';
  }

}

@webPage
export class GroupInviteSuccessPage extends BasePage {
  readonly successTitle = this.page.getByText(/^success!$/i);
  readonly addedMessage = this.page.getByText(/has been successfully added\./);
  readonly emailSentMessage = this.page.getByText(/inviting them to access the LS Trust Group Portal\./);
  readonly statusHint = this.page.getByText('You can check the status of the account from the LS Trust Producer Portal any time.', { exact: true });
  readonly addAnotherGroupLink = this.page.getByRole('link', { name: 'Add Another Group', exact: true });
  readonly homeLink = this.page.getByRole('link', { name: 'Home', exact: true });

  name(): string {
    return 'Group Invite Success Page';
  }
}

@webPage
export class GroupAccountPage extends BasePage {
  readonly accountName = this.page.getByTestId('viewAccountHeaderCard').getByTestId('accountName');
  readonly accountStatus = this.page.getByTestId('accountStatus');
  readonly effectiveDate = this.page.getByTestId('accountMeta_effective');
  readonly agent = this.page.getByTestId('accountMeta_agent');
  readonly businessAddress = this.page.getByTestId('businessAddress');
  readonly groupAdminName = this.page.getByTestId('groupAdminName_0');
  readonly companyPhone = this.page.getByTestId('companyPhone');
  readonly groupNumber = this.page.getByTestId('accountMeta_groupId');
  readonly planYear = this.page.getByTestId('viewAccountHeaderCard').getByTestId('planYear').first();
  readonly enrollmentJourney = this.page.getByTestId('groupOnboardingTimeline');
  readonly completedMilestones = this.page.getByTestId('timelineRow_DONE');
  readonly upcomingMilestones = this.page.getByTestId('timelineRow_UPCOMING');
  readonly mailingAddress = this.page.getByTestId('companyMailingAddress');
  readonly organizationType = this.page.getByTestId('organizationType');
  readonly federalTaxId = this.page.getByTestId('federalTaxID');
  readonly groupIdDetail = this.page.getByTestId('groupId');
  readonly enrollmentMethod = this.page.getByTestId('enrollment_method');
  readonly brokerAgentName = this.page.getByTestId('agentName');
  readonly addMemberManuallyButton = this.page.getByRole('button', { name: 'Add Member Manually', exact: true });
  readonly addMembersFromFileButton = this.page.getByRole('button', { name: 'Add Members from Census File', exact: true });
  readonly senderEmailSetup = this.page.getByTestId('senderEmailSetup');
  readonly useMyEmailButton = this.page.getByTestId('useMyEmail');
  readonly senderNameInput = this.senderEmailSetup.getByRole('textbox', { name: 'Sender name (optional)' });
  readonly accountDetailsTab = this.page.getByRole('navigation').getByRole('button', { name: 'Account Details', exact: true });
  readonly membersTab = this.page.getByRole('navigation').getByRole('button', { name: 'Members', exact: true });
  readonly emailsTab = this.page.getByRole('navigation').getByRole('button', { name: 'Emails', exact: true });
  readonly emailSettingsTab = this.page.getByRole('navigation').getByRole('button', { name: 'Email Settings', exact: true });
  readonly tableRows = this.page.getByTestId('tableCard').locator('tbody tr');
  readonly myAccountLink = this.page.getByTestId('myAccount');
  readonly pageTabs = this.page.getByRole('navigation')
    .filter({ has: this.page.getByRole('button', { name: 'Account Details', exact: true }) }).getByRole('button');

  name(): string {
    return 'Group Account Page';
  }

}

abstract class HybridSetupStep extends BasePage {
  readonly companyDetailsTab = this.page.getByTestId('accountDetailsTab');
  readonly enrollmentDatesTab = this.page.getByTestId('enrollmentDatesTab');
  readonly memberCensusTab = this.page.getByTestId('employeeCensusTab');
  readonly previousButton = this.page.getByRole('button', { name: 'Previous', exact: true });
  readonly nextButton = this.page.getByRole('button', { name: 'Next', exact: true });
  readonly errorMessage = this.page.getByTestId('errorMessage');
  readonly pageBody = this.page.locator('body');
}

@webPage
export class HybridCompanyDetailsPage extends HybridSetupStep {
  readonly agentSelect = this.reactSelect('agent');
  readonly agencyInput = this.page.getByLabel('Agency', { exact: true });
  readonly effectiveDateInput = this.page.locator('input[name="requestedEffectiveDate"]');
  readonly groupNameInput = this.page.getByLabel('Group Name', { exact: true });
  readonly dbaNameInput = this.page.getByLabel('DBA Name (optional)', { exact: true });
  readonly eligibleMemberCountInput = this.page.getByLabel('Eligible Member Count', { exact: true });
  readonly address1Input = this.page.getByTestId('address1');
  readonly cityInput = this.page.getByTestId('city');
  readonly zipCodeInput = this.page.getByTestId('zipCode');
  readonly sameAsBusinessAddress = this.page.getByLabel('Same as Business Address', { exact: true });
  readonly mailAddress1Input = this.page.getByTestId('mailAddress1');
  readonly mailCityInput = this.page.getByTestId('mailCity');
  readonly mailZipCodeInput = this.page.getByTestId('mailZipCode');
  readonly groupAdminEmailInput = this.page.getByLabel('Group Admin Email', { exact: true });
  readonly organizationTypeSelect = this.reactSelect('organizationType');
  readonly otherExplainInput = this.page.getByLabel('Other (Explain)', { exact: true });
  readonly einRadio = this.page.locator('#taxIdentificationNumberType_ein');
  readonly ssnRadio = this.page.locator('#taxIdentificationNumberType_ssn');
  readonly tinInput = this.page.getByLabel('Tax Identification Number (TIN)', { exact: true });
  readonly otherExplainError = this.fieldError('otherOrg');
  readonly eligibleMemberCountError = this.fieldError('groupSize');
  readonly tinError = this.fieldError('taxIdentificationNumberMasked');

  name(): string {
    return 'Hybrid Company Details Page';
  }

}

@webPage
export class HybridEnrollmentDatesPage extends HybridSetupStep {
  readonly title = this.page.getByText('Enrollment Dates', { exact: true }).last();
  readonly startDateInput = this.page.locator('input[name="startDateValue"]');
  readonly endDateInput = this.page.locator('input[name="endDateValue"]');
  readonly startDateLabel = this.page.locator('label[for="startDateValue"]');
  readonly endDateLabel = this.page.locator('label[for="endDateValue"]');
  readonly startDateRequiredMarker = this.requiredMarker('startDateValue');
  readonly endDateRequiredMarker = this.requiredMarker('endDateValue');
  readonly startDateError = this.fieldError('startDateValue');
  readonly endDateError = this.fieldError('endDateValue');

  name(): string {
    return 'Hybrid Enrollment Dates Page';
  }

}

@webPage
export class HybridMemberCensusPage extends HybridSetupStep {
  readonly uploadHeading = this.page.getByTestId('hybridCensusUploadHeading');
  readonly uploadGuide = this.page.getByTestId('censusUploadGuide');
  readonly templateButton = this.page.getByTestId('censusTemplate');
  readonly uploadArea = this.page.getByTestId('files').first();
  readonly censusFileInput = this.uploadArea.locator('input[type="file"]');
  readonly replaceWarning = this.page.getByTestId('censusReplaceWarning');
  readonly uploadResult = this.page.getByTestId('uploadStatusLabel');
  readonly uploadStatus = this.page.getByTestId('uploadStatusValue');
  readonly totalMembers = this.page.getByTestId('totalEmployeesValue');
  readonly successfulMembers = this.page.getByTestId('successEmployeesValue');
  readonly membersNeedingAttention = this.page.getByTestId('failedEmployeesValue');
  readonly rowErrors = this.page.getByTestId(/^censusRowError_\d+$/);
  readonly membersTable = this.page.getByTestId('tableCard');
  readonly memberNames = this.page.getByTestId(/^employeeName\d+$/);
  readonly memberClasses = this.page.getByTestId(/^employeeClass_\d+$/);
  readonly firstMemberName = this.page.getByTestId('tableName_tbody_0_1');
  readonly firstMemberActions = this.page.getByTestId('row_0');
  readonly deleteMenuItem = this.page.getByRole('menuitem', { name: 'Delete', exact: true });
  readonly noMembersText = this.page.getByTestId('tableCard').getByText('No members yet', { exact: true });
  readonly completeSetupButton = this.page.getByRole('button', { name: 'Complete Setup', exact: true });
  readonly confirmDialog = this.page.getByRole('dialog');
  readonly confirmCompleteButton = this.page.getByRole('dialog').getByRole('button', { name: 'Complete Setup', exact: true });
  readonly confirmCancelButton = this.page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true });
  readonly confirmSaveAndSendButton = this.page.getByRole('dialog').getByRole('button', { name: 'Save and Send', exact: true });
  readonly saveAndSendToGroupButton = this.page.getByRole('button', { name: 'Save and Send to Group', exact: true });
  readonly memberRows = this.page.getByRole('row');
  readonly memberTableRows = this.membersTable.locator('tbody tr');
  readonly confirmDeleteButton = this.page.getByRole('dialog').getByRole('button', { name: 'Confirm', exact: true });
  // The members, or the empty-list text, once the table has loaded
  readonly membersListed = this.memberNames.first().or(this.noMembersText);
  readonly setupCompleteMessage = this.page.getByText(/all set/i).first();

  name(): string {
    return 'Hybrid Member Census Page';
  }

  readonly selectAllMembers = this.page.getByLabel('Select All', { exact: true });
  readonly deleteSelectedButton = this.page.getByRole('button', { name: 'Delete Selected', exact: true });

}

/** Member sign-up opened from the enrollment invitation. */
@webPage
export class MemberSignUpPage extends BasePage {
  readonly gettingStartedTitle = this.page.getByText('Getting Started', { exact: true });
  readonly emailAddressInput = this.page.getByRole('textbox', { name: 'Email Address' });
  readonly sendCodeButton = this.page.getByRole('button', { name: 'Send Code', exact: true });
  readonly signInButton = this.page.getByRole('button', { name: 'Sign In', exact: true });

  name(): string {
    return 'Member Sign Up Page';
  }
}
