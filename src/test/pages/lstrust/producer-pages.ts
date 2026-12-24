import { webPage } from '../../../main/web-page';
import { BasePage } from './base-page';

@webPage
export class AgentRecordPage extends BasePage {
  readonly agentName = this.page.getByTestId('manageAgentHeaderCard').getByTestId('agentName');
  readonly dateOfBirth = this.page.getByTestId('agentDob');
  readonly alternatePhone = this.page.getByTestId('mobilePhoneAlternate');
  readonly lineOfBusiness = this.page.getByTestId('lineOfBusiness');
  readonly table = this.page.getByTestId('tableCard');
  readonly tableRows = this.page.getByTestId('tableCard').getByRole('row');
  readonly documentsTab = this.page.getByRole('navigation').getByRole('button', { name: 'Documents', exact: true });
  readonly emailsTab = this.page.getByRole('navigation').getByRole('button', { name: 'Emails', exact: true });

  name(): string {
    return 'Agent Record Page';
  }

  readonly agencyLink = this.page.getByTestId('manageAgentHeaderCard').getByTestId('agencyName');
  readonly routingNumber = this.page.getByTestId('routingNumber');
  readonly accountNumber = this.page.getByTestId('accountNumber');

}

@webPage
export class ProducersPage extends BasePage {
  readonly addAgentButton = this.page.getByRole('button', { name: 'Add Agent', exact: true });
  readonly filtersButton = this.page.getByRole('button', { name: 'Filters', exact: true });
  readonly agentNameFilter = this.page.locator('#agentName');
  readonly agentNpnFilter = this.page.getByPlaceholder('Agent NPN', { exact: true });
  readonly agentsTable = this.page.getByTestId('tableCard');
  readonly firstAgentName = this.page.getByTestId('allAgentsQueue_agentName_0');
  readonly listSelector = this.page.getByText('All Agents', { exact: true }).first();
  readonly listOptions = this.page.locator('[id*="-option-"]');
  readonly resultsCount = this.page.getByText(/Displaying\s.*\sresults/).first();
  readonly tableHeader = this.page.getByTestId('tableCard').locator('thead');
  readonly firstRow = this.page.locator('tbody tr').first();
  readonly firstRowActionButton = this.page.locator('[data-cy^="action_"]').first();
  readonly menuItems = this.page.getByRole('menuitem');
  readonly npnFilterChip = this.page.getByText(/Agent NPN:/).first();
  readonly agentRows = this.page.locator('tbody tr');
  readonly firstAgentLink = this.page.locator('tbody tr').first().getByRole('link').first();

  name(): string {
    return 'Producers Page';
  }

}

@webPage
export class AgentInformationPage extends BasePage {
  readonly agentInformationTab = this.page.getByTestId('agentInformationTab');
  readonly licenseAndEoTab = this.page.getByTestId('licenseAndEOTab');
  readonly agencyInformationTab = this.page.getByTestId('agencyInformationTab');
  readonly backgroundTab = this.page.getByTestId('backgroundTab');
  readonly termsTab = this.page.getByTestId('termsAndConditionsTab');
  readonly principalAgentYes = this.page.getByRole('radio', { name: 'Yes', exact: true });
  readonly principalAgentNo = this.page.getByRole('radio', { name: 'No', exact: true });
  readonly npnInput = this.page.getByLabel('National Producer Number (NPN)', { exact: true });
  readonly firstNameInput = this.page.getByLabel('First Name', { exact: true });
  readonly middleNameInput = this.page.getByLabel('Middle Name', { exact: true });
  readonly lastNameInput = this.page.getByLabel('Last Name (include suffix, if applicable)', { exact: true });
  readonly dateOfBirthInput = this.page.getByPlaceholder(/^MM[-/]DD[-/]YYYY$/);
  readonly emailInput = this.page.getByLabel('Email Address', { exact: true });
  readonly mobilePhoneInput = this.page.getByLabel('Mobile Phone', { exact: true });
  readonly alternatePhoneInput = this.page.getByLabel('Alternate Phone', { exact: true });
  readonly brandingSection = this.page.getByText('Branding & Website', { exact: true });
  readonly websiteSuffixInput = this.page.getByLabel('Personalized Website Suffix', { exact: true });
  readonly brandColorButton = this.page.getByTestId('brandHue');
  readonly agentLogoUpload = this.page.getByTestId('agentLogo');
  readonly editBrandingPageButton = this.page.getByRole('button', { name: 'Edit branding page', exact: true });
  readonly businessAddressSection = this.page.getByText('Business Address', { exact: true });
  readonly address1Input = this.page.getByTestId('addressLine1');
  readonly cityInput = this.page.getByTestId('city');
  readonly stateSelect = this.reactSelect('state');
  readonly zipCodeInput = this.page.getByTestId('zipCode');
  readonly mailingAddressSection = this.page.getByText('Mailing Address', { exact: true });
  readonly sameAsBusinessAddress = this.page.getByLabel('Same as Business Address', { exact: true });
  readonly mailCityInput = this.page.getByTestId('mailCity');
  readonly mailZipCodeInput = this.page.getByTestId('mailZipCode');
  readonly lineOfBusinessGroup = this.page.getByRole('checkbox', { name: 'Group', exact: true });
  readonly lineOfBusinessIndividual = this.page.getByRole('checkbox', { name: 'Individual', exact: true });
  readonly saveAndSendButton = this.page.getByRole('button', { name: 'Save and Send Invitation to Onboard', exact: true });
  readonly nextButton = this.page.getByRole('button', { name: 'Next', exact: true });
  readonly agentLogoFileInput = this.page.getByTestId('agentLogo').locator('input[type="file"]');
  readonly fieldErrors = this.page.getByTestId(/^errorAt_/);
  readonly npnRequiredMarker = this.requiredMarker('npn').first();
  readonly firstNameRequiredMarker = this.requiredMarker('firstName').first();
  readonly middleNameRequiredMarker = this.requiredMarker('middleName');
  readonly lastNameRequiredMarker = this.requiredMarker('lastName').first();
  readonly dateOfBirthRequiredMarker = this.requiredMarker('dob').first();
  readonly emailRequiredMarker = this.requiredMarker('emailId').first();
  readonly mobilePhoneRequiredMarker = this.requiredMarker('businessPhone');
  readonly alternatePhoneRequiredMarker = this.requiredMarker('alternatePhone');
  readonly websiteSuffixRequiredMarker = this.requiredMarker('slug').first();
  readonly addressRequiredMarker = this.requiredMarker('addressLine1').first();
  readonly cityRequiredMarker = this.requiredMarker('city').first();
  readonly stateRequiredMarker = this.requiredMarker('state').first();
  readonly zipCodeRequiredMarker = this.requiredMarker('zipCode').first();
  readonly npnError = this.fieldError('npn');
  readonly firstNameError = this.fieldError('firstName');
  readonly lastNameError = this.fieldError('lastName');
  readonly dateOfBirthError = this.fieldError('dob');
  readonly emailError = this.fieldError('emailId');
  readonly mobilePhoneError = this.fieldError('businessPhone');
  readonly websiteSuffixError = this.fieldError('slug');
  readonly cityError = this.fieldError('city');
  readonly zipCodeError = this.fieldError('zipCode');
  readonly mailCityError = this.fieldError('mailCity');
  readonly mailZipCodeError = this.fieldError('mailZipCode');
  /** The fixed hues; the first option of the list is the current colour. */
  readonly hueOptions = this.page.getByRole('listbox', { name: 'Hue options' }).locator('[role="option"]:not(:first-child)');
  readonly firstHueOption = this.hueOptions.and(this.page.getByRole('option', { name: 'Hue 0 degrees', exact: true }));
  readonly lastHueOption = this.hueOptions.and(this.page.getByRole('option', { name: 'Hue 345 degrees', exact: true }));
  readonly blueHueOption = this.hueOptions.and(this.page.getByRole('option', { name: 'Hue 210 degrees', exact: true }));

  name(): string {
    return 'Agent Information Page';
  }

}

@webPage
export class AgentInviteSuccessPage extends BasePage {
  readonly successTitle = this.page.getByText(/^success!$/i);
  readonly message = this.page.getByText('Your entered information has been saved, and an Invitation to Onboard has been sent to this Producer’s email address on file.', { exact: true });
  readonly proceedToHomeButton = this.page.getByTestId('proceedToHome');

  name(): string {
    return 'Agent Invite Success Page';
  }
}

abstract class AgentStep extends BasePage {
  readonly previousButton = this.page.getByRole('button', { name: 'Previous', exact: true });
  readonly nextButton = this.page.getByRole('button', { name: 'Next', exact: true });
}

@webPage
export class AgentLicensePage extends AgentStep {
  readonly title = this.page.getByText('License and E&O', { exact: true }).last();
  readonly licenseSectionHeading = this.page.getByTestId('licenseInformationSectionHeading');
  readonly licenseHint = this.page.getByText('A license is required in each state you plan to market the product.', { exact: true });
  readonly addLicensesButton = this.page.getByRole('button', { name: 'Add Licenses', exact: true });
  readonly licenseRows = this.page.getByTestId(/^licenseInformationTable_tbody_\d+$/);
  readonly eoSection = this.page.getByTestId('eoInformationSection');
  readonly eoCarrierNameInput = this.page.getByLabel('E&O Carrier Name', { exact: true });
  readonly eoPolicyNumberInput = this.page.getByLabel('E&O Policy Number', { exact: true });
  readonly coverageQuestion = this.page.getByText('Is your E&O coverage limit equal to or greater than $500,000 per occurrence?', { exact: true });
  readonly coverageYes = this.page.getByRole('radio', { name: 'Yes', exact: true });
  readonly policyholderInput = this.page.getByLabel('Name of Policyholder', { exact: true });
  readonly eoEffectiveDateInput = this.page.locator('input[name="eoEffectiveDate"]');
  readonly eoExpirationDateInput = this.page.locator('input[name="eoExpirationDate"]');
  readonly eoDocumentsUpload = this.page.getByTestId('files').last();
  readonly eoDocumentsFileInput = this.page.getByTestId('files').last().locator('input[type="file"]');
  readonly eoCarrierNameLabel = this.page.getByText('E&O Carrier Name', { exact: true });
  readonly licenseTableHeader = this.page.getByTestId('licenseInformationTable_thead');
  readonly errorMessage = this.page.getByTestId('errorMessage');
  readonly eoCarrierNameError = this.fieldError('eoCarrierName');
  readonly eoPolicyNumberError = this.fieldError('eoPolicyNumber');
  readonly policyholderError = this.fieldError('policyHolderName');
  readonly eoEffectiveDateError = this.fieldError('eoEffectiveDate');
  readonly eoExpirationDateError = this.fieldError('eoExpirationDate');
  readonly licenseDialog = this.page.getByTestId('modalForm');
  readonly licenseDialogTitle = this.page.getByTestId('modalForm').getByText('Add License', { exact: true });
  readonly licenseNumberLabel = this.page.getByTestId('modalForm').getByText('License Number', { exact: true });
  readonly leaveWarning = this.page.getByText('If you leave now, you will lose your unsaved changes. Are you sure you wish to continue?', { exact: true });
  readonly residentRadio = this.page.getByTestId('modalForm').getByRole('radio', { name: 'Resident', exact: true });
  readonly nonResidentRadio = this.page.getByTestId('modalForm').getByRole('radio', { name: 'Non-Resident', exact: true });
  readonly licenseEntitySelect = this.reactSelect('licenseEntity', this.page.getByTestId('modalForm'));
  readonly licenseStateSelect = this.reactSelect('licenseState', this.page.getByTestId('modalForm'));
  readonly licenseTypeSelect = this.reactSelect('licenseType', this.page.getByTestId('modalForm'));
  readonly licenseNumberInput = this.page.getByTestId('modalForm').getByLabel('License Number', { exact: true });
  readonly licenseEffectiveDateInput = this.page.getByTestId('modalForm').locator('input[name="effectiveDate"]');
  readonly licenseExpirationDateInput = this.page.getByTestId('modalForm').locator('input[name="expirationDate"]');
  readonly dialogSaveButton = this.page.getByTestId('modalOnSubmit');
  readonly dialogCancelButton = this.page.getByTestId('modalOnClose');
  readonly leaveWarningYesButton = this.page.getByRole('dialog').filter({ hasText: 'you will lose your unsaved changes' }).getByRole('button', { name: 'Yes', exact: true });

  name(): string {
    return 'Agent License and E&O Page';
  }

}

@webPage
export class AgentAgencyPage extends AgentStep {
  readonly agencyNameInput = this.page.getByLabel('Agency Name', { exact: true });
  readonly standardCategory = this.page.locator('label[for="agencyCategory_STANDARD"]');
  readonly agencyLogoUpload = this.page.getByTestId('agencyLogo');
  readonly agencyAdminSection = this.page.getByTestId('agencyAdminInformationSection');
  readonly sameAsPrincipalAgent = this.page.getByLabel('Same as Principal Agent', { exact: true });
  readonly adminFirstNameInput = this.page.getByLabel('Agency Admin First Name', { exact: true });
  readonly adminLastNameInput = this.page.getByLabel('Agency Admin Last Name (include suffix, if applicable)', { exact: true });
  readonly adminEmailInput = this.page.getByLabel('Agency Admin Email', { exact: true });
  readonly businessAddressSection = this.page.getByTestId('businessAddressSection');
  readonly bankingSection = this.page.getByTestId('bankingInformationSection');
  readonly accountHolderInput = this.page.getByLabel('Account Holder Name', { exact: true });
  readonly routingNumberInput = this.page.getByLabel('Routing Number', { exact: true });
  readonly accountNumberInput = this.page.getByLabel('Account Number', { exact: true });
  readonly confirmAccountNumberInput = this.page.getByLabel('Confirm Account Number', { exact: true });
  readonly checkingAccount = this.page.locator('label[for="accountType_checking"]');
  readonly w9Section = this.page.getByTestId('w9InformationSection');
  readonly w9Manual = this.page.locator('label[for="w9InformationMethod_manual"]');
  readonly w9Upload = this.page.getByTestId('producerW9Documents');
  readonly w9FileInput = this.page.getByTestId('producerW9Documents').locator('input[type="file"]');
  readonly agencyLogoFileInput = this.page.getByTestId('agencyLogo').locator('input[type="file"]');
  readonly agencyLogoArea = this.page.getByTestId('agencyLogo').locator('xpath=..');
  readonly w9Row = this.page.getByRole('row', { name: 'w9-form' });
  readonly agencyNameError = this.fieldError('agencyName');
  readonly adminFirstNameError = this.fieldError('contactFirstName');
  readonly adminLastNameError = this.fieldError('contactLastName');
  readonly adminEmailError = this.fieldError('contactEmail');

  name(): string {
    return 'Agent Agency Information Page';
  }

}

@webPage
export class AgentBackgroundPage extends AgentStep {
  readonly requiredMessages = this.page.getByText('Required', { exact: true }).filter({ visible: true });
  readonly lastRequiredMessage = this.requiredMessages.nth(4);
  readonly question1NoAnswer = this.page.locator('label[for="answer_1_no"]');
  readonly question2NoAnswer = this.page.locator('label[for="answer_2_no"]');
  readonly question3NoAnswer = this.page.locator('label[for="answer_3_no"]');
  readonly question4NoAnswer = this.page.locator('label[for="answer_4_no"]');
  readonly question5NoAnswer = this.page.locator('label[for="answer_5_no"]');
  readonly question1No = this.page.locator('#answer_1_no');
  readonly question2No = this.page.locator('#answer_2_no');
  readonly question3No = this.page.locator('#answer_3_no');
  readonly question4No = this.page.locator('#answer_4_no');
  readonly question5No = this.page.locator('#answer_5_no');
  readonly saveAndExitButton = this.page.getByRole('button', { name: 'Save and Exit', exact: true });
  readonly saveAndSendButton = this.page.getByRole('button', { name: 'Save and Send Invitation to Onboard', exact: true });

  name(): string {
    return 'Agent Background Page';
  }

}

@webPage
export class AgentTermsPage extends AgentStep {
  readonly reviewAgreementsHeading = this.page.getByTestId('reviewProducerAgreements');
  readonly reviewAllDocumentsButton = this.page.getByRole('button', { name: 'Review All Documents', exact: true });
  readonly reviewedCheckbox = this.page.getByLabel('I have reviewed all of the above document(s)', { exact: true });
  readonly reviewedLabel = this.page.locator('label[for="review"]');
  readonly acknowledgementTitles = this.page.getByTestId(/^ackTitle_\d+$/);
  readonly typeSignatureOption = this.page.locator('label[for="eSignMethod_typeESign"]');
  readonly signatureNameInput = this.page.getByLabel('Signature Name', { exact: true });
  readonly signatureExpectedName = this.page.getByTestId('typedSignatureNameText');
  readonly submitButton = this.page.getByRole('button', { name: 'Submit', exact: true });
  readonly documentsDialog = this.page.getByRole('dialog');
  readonly doneReviewingButton = this.page.getByRole('button', { name: 'Done / Return to List', exact: true });
  readonly documentButtons = this.page.getByRole('dialog').getByRole('button');
  readonly reviewedBadges = this.page.getByText('Reviewed', { exact: true });
  readonly acknowledgement1 = this.page.locator('label[for="acknowledgeAndAgree_1"]');
  readonly acknowledgement2 = this.page.locator('label[for="acknowledgeAndAgree_2"]');
  readonly acknowledgement3 = this.page.locator('label[for="acknowledgeAndAgree_3"]');
  readonly signatureError = this.fieldError('typedSignatureName');

  name(): string {
    return 'Agent Terms and Conditions Page';
  }

}

@webPage
export class AgentOnboardingCompletePage extends BasePage {
  readonly successTitle = this.page.getByText(/^success!$/i);
  readonly congratulations = this.page.getByText('Congratulations! You’re on your way to becoming a LS Trust Producer!', { exact: true });
  readonly confirmationEmailNote = this.page.getByText('(We also sent a confirmation email)', { exact: true });
  readonly producerPortalButton = this.page.getByRole('link', { name: 'Producer Portal', exact: true }).or(this.page.getByRole('button', { name: 'Producer Portal', exact: true }));

  name(): string {
    return 'Agent Onboarding Complete Page';
  }
}
