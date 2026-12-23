import { expect } from '@playwright/test';
import { webPage } from '../../../main/web-page';
import { BasePage } from './base-page';

/** Selling agent as shown in the Agent dropdown ("Last, First"). */
export function sellingAgentName(d: Record<string, any>): string {
  return typeof d.agent === 'string' ? d.agent : `${d.agent.lastName}, ${d.agent.firstName}`;
}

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

  name(): string {
    return 'Add Group Page';
  }

  async open(): Promise<void> {
    await this.page.goto('/groups/add-account');
    await this.address1Input.waitFor();
  }

  static readonly FIELDS: Record<string, string> = {
    'Group Category': 'groupCategory', Agent: 'agent', Agency: 'agency', 'Requested Effective Date': 'requestedEffectiveDate',
    'Group Name': 'companyName', 'Eligible Member Count': 'groupSize', 'Address 1': 'address1', 'Address 2': 'address2', City: 'city',
    State: 'state', 'Zip Code': 'zipCode', 'Group Admin First Name': 'groupAdminFirstName', 'Group Admin Middle Name': 'groupAdminMiddleName',
    'Group Admin Last Name': 'groupAdminLastName', 'Group Admin Title': 'groupAdminTitle', 'Group Admin Email': 'groupAdminEmail',
    'Group Admin Phone': 'groupAdminPhone',
  };

  inputFor(field: string) {
    const map: Record<string, any> = {
      'Requested Effective Date': this.effectiveDateInput, 'Group Name': this.groupNameInput, 'Eligible Member Count': this.eligibleMemberCountInput,
      'Address 1': this.address1Input, 'Address 2': this.address2Input, City: this.cityInput, 'Zip Code': this.zipCodeInput,
      'Group Admin First Name': this.groupAdminFirstNameInput, 'Group Admin Middle Name': this.groupAdminMiddleNameInput,
      'Group Admin Last Name': this.groupAdminLastNameInput, 'Group Admin Title': this.groupAdminTitleInput,
      'Group Admin Email': this.groupAdminEmailInput, 'Group Admin Phone': this.groupAdminPhoneInput,
    };
    if (!map[field]) throw new Error(`No input mapped for field "${field}" on ${this.name()}`);
    return map[field];
  }

  /** agentId picks the agent by id, as several agents can share a name. */
  async fillHybridGroup(d: Record<string, any>, agentId?: string): Promise<void> {
    await this.hybridCategory.check();
    if (agentId) {
      await this.agentSelect.click();
      await this.page.keyboard.type(sellingAgentName(d), { delay: 20 });
      await this.page.getByTestId(`dropdownValue_${agentId}`).click();
    } else {
      await this.chooseOption(this.agentSelect, sellingAgentName(d));
    }
    await this.enterDate(this.effectiveDateInput, d.effectiveDate);
    await this.groupNameInput.fill(d.groupName);
    await this.eligibleMemberCountInput.fill(String(d.eligibleMemberCount));
    await this.address1Input.fill(d.address1);
    await this.address1Input.press('Tab');
    await this.cityInput.fill(d.city);
    await this.chooseOption(this.stateSelect, d.state);
    await this.zipCodeInput.fill(d.zipCode);
    await this.groupAdminFirstNameInput.fill(d.groupAdmin.firstName);
    await this.groupAdminLastNameInput.fill(d.groupAdmin.lastName);
    await this.groupAdminTitleInput.fill(d.groupAdmin.title);
    await this.groupAdminEmailInput.fill(d.groupAdmin.email);
    await this.groupAdminPhoneInput.fill(d.groupAdmin.phone);
    await this.groupAdminPhoneInput.press('Tab');
  }
}

/** Portal Admin: Groups lists (/groups/manage-accounts). */
@webPage
export class GroupListsPage extends BasePage {
  readonly filtersButton = this.page.getByRole('button', { name: 'Filters', exact: true });
  readonly accountNameFilter = this.page.locator('#accountName');
  readonly table = this.page.getByTestId('tableCard');

  name(): string {
    return 'Group Lists Page';
  }

  async open(list: string): Promise<void> {
    await this.page.goto('/groups/manage-accounts');
    await this.page.getByText(/Displaying\s.*\sresults/).first().waitFor({ timeout: 60000 });
    if (list === 'Group Accounts') return;
    await this.chooseList('Group Accounts', list);
  }

  async searchAccount(accountName: string): Promise<void> {
    if (!(await this.accountNameFilter.isVisible().catch(() => false))) await this.filtersButton.click();
    await this.accountNameFilter.fill(accountName);
    await this.accountNameFilter.press('Enter');
  }

  row(text: string) {
    return this.table.locator('tbody tr').filter({ hasText: text });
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

  name(): string {
    return 'Group Account Page';
  }

  async open(groupId: string): Promise<void> {
    await this.page.goto(`/view-account/${groupId}`);
    await this.accountName.waitFor();
  }

  tab(name: string) {
    return this.page.getByRole('navigation').getByRole('button', { name, exact: true });
  }

  tableRow(text: string) {
    return this.page.getByTestId('tableCard').locator('tbody tr').filter({ hasText: text });
  }
}

abstract class HybridSetupStep extends BasePage {
  readonly companyDetailsTab = this.page.getByTestId('accountDetailsTab');
  readonly enrollmentDatesTab = this.page.getByTestId('enrollmentDatesTab');
  readonly memberCensusTab = this.page.getByTestId('employeeCensusTab');
  readonly previousButton = this.page.getByRole('button', { name: 'Previous', exact: true });
  readonly nextButton = this.page.getByRole('button', { name: 'Next', exact: true });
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

  name(): string {
    return 'Hybrid Company Details Page';
  }

  /**
   * Opens Company Details and waits for the saved data.
   * Retries up to 3 times, as sign-in can redirect to the current set-up step.
   */
  async open(groupId: string): Promise<void> {
    for (let attempt = 1; ; attempt++) {
      await this.page.goto(`/groups/hybrid/company-details/${groupId}`);
      const loaded = await expect(this.groupNameInput).not.toHaveValue('', { timeout: 20000 }).then(() => true, () => false);
      if (loaded && this.page.url().includes('/company-details/')) return;
      if (attempt === 3) throw new Error(`Company Details did not open: the page is ${this.page.url()}`);
    }
  }

  /** Types a TIN into the masked field (it shows only the last 4 digits once typed). */
  async enterTin(tin: string): Promise<void> {
    await this.tinInput.click();
    await this.tinInput.press('ControlOrMeta+a');
    await this.tinInput.press('Backspace');
    await this.tinInput.pressSequentially(tin);
    await this.tinInput.press('Tab');
  }
}

@webPage
export class HybridEnrollmentDatesPage extends HybridSetupStep {
  readonly title = this.page.getByText('Enrollment Dates', { exact: true }).last();
  readonly startDateInput = this.page.locator('input[name="startDateValue"]');
  readonly endDateInput = this.page.locator('input[name="endDateValue"]');

  name(): string {
    return 'Hybrid Enrollment Dates Page';
  }

  async open(groupId: string): Promise<void> {
    await this.page.goto(`/groups/hybrid/enrollment-dates/${groupId}`);
    await this.startDateInput.waitFor();
  }
}

@webPage
export class HybridMemberCensusPage extends HybridSetupStep {
  readonly uploadHeading = this.page.getByTestId('hybridCensusUploadHeading');
  readonly uploadGuide = this.page.getByTestId('censusUploadGuide');
  readonly templateButton = this.page.getByTestId('censusTemplate');
  readonly uploadArea = this.page.getByTestId('files');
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

  name(): string {
    return 'Hybrid Member Census Page';
  }

  async open(groupId: string): Promise<void> {
    await this.page.goto(`/groups/hybrid/employee-census/${groupId}`);
    await this.uploadHeading.waitFor();
  }

  memberRow(fullNameLastFirst: string) {
    return this.page.getByRole('row').filter({ hasText: fullNameLastFirst });
  }

  readonly selectAllMembers = this.page.getByLabel('Select All', { exact: true });
  readonly deleteSelectedButton = this.page.getByRole('button', { name: 'Delete Selected', exact: true });

  async uploadCensus(filePath: string): Promise<void> {
    const area = this.uploadArea.first();
    // Track when the drop area leaves idle, so a fast upload isn't missed
    await area.evaluate((el) => {
      const tracked = el as HTMLElement & { lsUploadSeen?: boolean; lsUploadObserver?: MutationObserver };
      tracked.lsUploadObserver?.disconnect();
      tracked.lsUploadSeen = false;
      tracked.lsUploadObserver = new MutationObserver(() => {
        if (el.getAttribute('data-status') !== 'idle') tracked.lsUploadSeen = true;
      });
      tracked.lsUploadObserver.observe(el, { attributes: true, attributeFilter: ['data-status'] });
    });
    await area.locator('input[type="file"]').setInputFiles(filePath);
  }

  /** Waits for the upload result panel ("Complete" or "Needs attention"). */
  async waitForUploadResult(): Promise<void> {
    const area = this.uploadArea.first();
    const uploadStarted = () =>
      area.evaluate((el) => Boolean((el as HTMLElement & { lsUploadSeen?: boolean }).lsUploadSeen) || el.getAttribute('data-status') !== 'idle');
    await expect.poll(uploadStarted, { timeout: 10000 }).toBe(true).catch(() => undefined);
    await expect(area).toHaveAttribute('data-status', 'idle', { timeout: 60000 });
    await expect(this.uploadStatus).toBeVisible({ timeout: 60000 });
  }

  async deleteAllMembers(): Promise<void> {
    if (!(await this.memberNames.count())) return;
    await this.selectAllMembers.dispatchEvent('click');
    await this.deleteSelectedButton.click();
    const dialog = this.page.getByRole('dialog');
    if (await dialog.isVisible().catch(() => false)) {
      await dialog.getByRole('button', { name: /^(Delete|Confirm|Yes|Remove)/ }).last().click();
    }
  }
}
