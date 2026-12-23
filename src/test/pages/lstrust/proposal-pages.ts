import { Locator } from '@playwright/test';
import { webPage } from '../../../main/web-page';
import { BasePage } from './base-page';

/** Proposals list (/proposals). An agent sees only their own proposals ("Agent: Me"). */
@webPage
export class ProposalListPage extends BasePage {
  readonly createProposalButton = this.page.getByTestId('createProposal');
  readonly table = this.page.getByTestId('proposalTables');
  readonly emptyMessage = this.page.getByText('No Proposal Created by You', { exact: true });
  readonly statusFilterChip = this.page.getByText('Status: All', { exact: true }).filter({ visible: true }).first();
  readonly agentFilterChip = this.page.getByText('Agent: Me', { exact: true }).filter({ visible: true }).first();
  readonly proposalRows = this.page.locator('tbody tr');
  /** The last button of a row; use it inside one row. */
  readonly rowActionsButton = this.page.getByRole('button').last();

  name(): string {
    return 'Proposal List Page';
  }

  async open(): Promise<void> {
    await this.page.goto('/proposals');
    await this.page.getByText(/Displaying\s.*\sresults|No Proposal Created by You/).first().waitFor({ timeout: 60000 });
  }

  row(proposalName: string): Locator {
    return this.page.locator('tbody tr').filter({ hasText: proposalName });
  }

  /** Opens the actions menu (the last button) of a proposal row. */
  async openRowMenu(proposalName: string): Promise<void> {
    await this.row(proposalName).getByRole('button').last().click();
  }
}

/** The six steps of Create Proposal share the step bar and the Previous / Save as Draft / Next buttons. */
abstract class ProposalStepPage extends BasePage {
  readonly previousButton = this.page.getByTestId('previous');
  readonly saveAsDraftButton = this.page.getByTestId('saveAsDraft');
  readonly nextButton = this.page.getByTestId('next');
  readonly reviewMessage = this.page.getByText('Please review before continuing', { exact: true });
  readonly prospectBanner = this.page.getByText('Prospect', { exact: true }).locator('..');

  /** Step page path, e.g. "employee-census"; the proposal id follows it in the URL. */
  abstract path(): string;

  async open(proposalId: string): Promise<void> {
    await this.page.goto(`/proposals/${this.path()}/${proposalId}`);
    await this.nextButton.waitFor({ timeout: 60000 });
  }

  /** "Prospect" and the group name under the step title (the label is its own element, the name is text beside it). */
  prospect(groupName: string): Locator {
    return this.page.locator("div").filter({ has: this.page.getByText("Prospect", { exact: true }) }).filter({ hasText: groupName }).last();
  }
}

/** Step 1: Prospect Details (/proposals/prospect-details). */
@webPage
export class ProspectDetailsPage extends ProposalStepPage {
  readonly effectiveDateInput = this.page.locator('input[name="effectiveDate"]');
  readonly groupNameInput = this.page.getByTestId('groupName');
  readonly dbaNameInput = this.page.getByTestId('dbaName');
  readonly addressInput = this.page.getByPlaceholder('Start typing the address', { exact: true });
  readonly cityInput = this.page.getByTestId('city');
  readonly stateValue = this.page.locator('input[name="state"]');
  readonly zipCodeInput = this.page.getByTestId('zipcode');
  readonly industryInput = this.page.getByTestId('industry');
  readonly eligibleEmployeeCountInput = this.page.getByTestId('eligibleEmployeeCount');
  readonly contactFirstNameInput = this.page.getByTestId('contactFirstName');
  readonly contactLastNameInput = this.page.getByTestId('contactLastName');
  readonly contactTitleInput = this.page.getByTestId('contactTitle');
  readonly contactEmailInput = this.page.getByTestId('contactEmail');
  readonly contactPhoneInput = this.page.getByTestId('contactPhone');
  readonly proposalNameInput = this.page.getByTestId('proposalName');
  readonly validUntilInput = this.page.locator('input[name="validUntil"]');
  readonly savedMessage = this.page.getByText('Prospect details saved.', { exact: true });
  readonly addressSuggestions = this.page.getByRole('option');
  readonly effectiveDateError = this.fieldError('effectiveDate');
  readonly groupNameError = this.fieldError('groupName');
  readonly cityError = this.fieldError('city');
  readonly zipCodeError = this.fieldError('zipcode');
  readonly eligibleEmployeeCountError = this.fieldError('eligibleEmployeeCount');
  readonly contactFirstNameError = this.fieldError('contactFirstName');
  readonly contactLastNameError = this.fieldError('contactLastName');
  readonly contactEmailError = this.fieldError('contactEmail');
  readonly proposalNameError = this.fieldError('proposalName');
  readonly validUntilError = this.fieldError('validUntil');

  /** Field ids of the mandatory fields, as used by their errorAt_ message. */
  static readonly REQUIRED_FIELDS: Record<string, string> = {
    'Requested Effective Date': 'effectiveDate', 'Group Name': 'groupName', City: 'city', 'Zip Code': 'zipcode',
    'Eligible Employee Count': 'eligibleEmployeeCount', 'Contact First Name': 'contactFirstName', 'Contact Last Name': 'contactLastName',
    Email: 'contactEmail', 'Proposal Name': 'proposalName', 'Valid Until': 'validUntil',
  };

  name(): string {
    return 'Prospect Details Page';
  }

  path(): string {
    return 'prospect-details';
  }

  async openNew(): Promise<void> {
    await this.page.goto('/proposals/prospect-details');
    await this.groupNameInput.waitFor({ timeout: 60000 });
  }

  /** Types the address and picks the suggestion, which fills in City, State and Zip Code. */
  async chooseAddress(search: string, suggestion: string): Promise<void> {
    await this.addressInput.fill(search);
    await this.page.getByRole('option', { name: suggestion, exact: true }).click();
  }
}

/** Step 2: Employee Census (/proposals/employee-census/<id>). */
@webPage
export class ProposalCensusPage extends ProposalStepPage {
  readonly manualEntryOption = this.page.getByRole('radio', { name: /^Enter employees manually/ });
  readonly addEmployeeButton = this.page.getByRole('button', { name: 'Add Employee', exact: true }).first();
  readonly employeeCount = this.page.getByText(/^\d+ employees?$/).first();
  readonly allReady = this.page.getByText('All ready', { exact: true });
  readonly dialog = this.page.getByRole('dialog');
  readonly uploadCensusOption = this.page.getByRole('radio', { name: /^Upload a census file/ });
  readonly censusRows = this.page.locator('tbody tr');
  readonly dialogTitle = this.dialog.getByText('Employee Information', { exact: true });
  readonly firstNameInput = this.dialog.getByTestId('firstName');
  readonly lastNameInput = this.dialog.getByTestId('lastName');
  readonly dateOfBirthInput = this.dialog.locator('input[name="dob"]');
  readonly sexDropdown = this.reactSelect('gender', this.dialog);
  readonly zipCodeInput = this.dialog.getByTestId('zipcode');
  readonly stateDropdown = this.reactSelect('state', this.dialog);
  readonly spouseIncludedDropdown = this.reactSelect('spouseIncluded', this.dialog);
  readonly spouseDateOfBirthInput = this.dialog.locator('input[name="spouseDob"]');
  readonly spouseSexDropdown = this.reactSelect('spouseGender', this.dialog);
  readonly childrenInput = this.dialog.getByTestId('children');
  readonly saveEmployeeButton = this.dialog.getByRole('button', { name: 'Save', exact: true });

  name(): string {
    return 'Proposal Census Page';
  }

  path(): string {
    return 'employee-census';
  }

  row(lastNameFirstName: string): Locator {
    return this.page.locator('tbody tr').filter({ hasText: lastNameFirstName });
  }

  /** Adds one employee through the Add Employee form. */
  async addEmployee(e: Record<string, any>): Promise<void> {
    const d = this.dialog;
    await this.addEmployeeButton.click();
    await d.getByTestId('firstName').fill(e.firstName);
    await d.getByTestId('lastName').fill(e.lastName);
    await this.enterFormDate(d.locator('input[name="dob"]'), e.dateOfBirth);
    await this.chooseOption(this.reactSelect('gender', d), e.sex);
    await d.getByTestId('zipcode').fill(e.zipCode);
    await this.chooseOption(this.reactSelect('state', d), e.state);
    if (e.spouse) {
      await this.chooseOption(this.reactSelect('spouseIncluded', d), 'Yes');
      await this.enterFormDate(d.locator('input[name="spouseDob"]'), e.spouse.dateOfBirth);
      await this.chooseOption(this.reactSelect('spouseGender', d), e.spouse.sex);
    }
    await d.getByTestId('children').fill(String(e.children ?? 0));
    await d.getByRole('button', { name: 'Save', exact: true }).click();
    await d.waitFor({ state: 'hidden' });
  }

  /** The date picker stays open after typing and covers the next field; clicking the form's heading closes it. */
  private async enterFormDate(input: Locator, mmddyyyy: string): Promise<void> {
    await input.fill(mmddyyyy);
    await this.dialog.getByText('Employee Information', { exact: true }).click();
  }
}

/** Step 3: Plans to Quote (/proposals/plans-to-quote/<id>). */
@webPage
export class PlansToQuotePage extends ProposalStepPage {
  readonly everythingButton = this.page.getByTestId('quickPick_everything');
  readonly clearAllButton = this.page.getByTestId('quickPick_clearAll');
  readonly selectionSummary = this.page.getByTestId('plansSelectedSummary');
  readonly bundleRequiredMessage = this.page.getByText('Pick at least one major medical plan bundle to quote.', { exact: true });
  readonly bundles = this.page.locator('[data-cy^="quoteBundle_"]').filter({ has: this.page.getByRole('heading') });
  readonly bundleToggle = this.page.locator('[data-cy^="quoteBundleToggle_"]');

  name(): string {
    return 'Plans To Quote Page';
  }

  path(): string {
    return 'plans-to-quote';
  }

  bundle(name: string): Locator {
    return this.page.locator('[data-cy^="quoteBundle_"]').filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }

  async addBundle(name: string): Promise<void> {
    await this.bundle(name).locator('[data-cy^="quoteBundleToggle_"]').click();
  }
}

/** Step 4: Rates & Pricing (/proposals/rates-and-pricing/<id>). Rates come from Molli Health, member by member. */
@webPage
export class RatesAndPricingPage extends ProposalStepPage {
  readonly ratesRetrieved = this.page.getByText(/^Rates retrieved/);
  readonly membersPriced = this.page.getByText(/^\d+ members? priced by Molli Health$/);
  readonly lowestCostCard = this.page.getByTestId('lowestCostCard');
  readonly pricedBundles = this.page.locator('[data-cy^="pricingBundle_"]');
  readonly byPlanTab = this.page.getByTestId('pricingView_byPlan');
  readonly byMemberTab = this.page.getByTestId('pricingView_byMember');
  readonly voluntaryTab = this.page.getByTestId('pricingView_voluntary');
  readonly refreshRatesButton = this.page.getByTestId('refreshRates');

  name(): string {
    return 'Rates And Pricing Page';
  }

  path(): string {
    return 'rates-and-pricing';
  }

  pricedBundle(name: string): Locator {
    return this.pricedBundles.filter({ hasText: name });
  }

  /** Reloads the page and returns the rates the portal API (getGroupProposalRates) sends it. */
  async loadRates(): Promise<ProposalRates> {
    // Waits from the start of the reload, so an answer to the page before it is not read
    await this.page.reload({ waitUntil: 'commit' });
    const response = await this.page.waitForResponse((r) => r.url().endsWith('/graphql') && (r.request().postData() || '').includes('getGroupProposalRates('), { timeout: 60_000 });
    const json = await response.json();
    return json.data.getGroupProposalRates;
  }
}

/** The part of the getGroupProposalRates answer that the tests check. */
export interface ProposalRates {
  ratesStatus: string;
  ratesFailureReason: string | null;
  externalQuotesDone: number;
  externalQuotesTotal: number;
  memberCount: number;
  issues: { firstName: string; lastName: string; planName: string; message: string }[];
  bundles: { displayName: string; monthlyTotal: number; memberCount: number; incomplete: boolean }[];
}

/** Step 5: Proposal Document (/proposals/proposal-document/<id>). Next creates the files and locks the version. */
@webPage
export class ProposalDocumentPage extends ProposalStepPage {
  readonly lsTrustTemplate = this.page.getByRole('radio', { name: /^L&S Trust/ });
  readonly coverMessage = this.page.getByTestId('coverMessage');
  readonly contactNameInput = this.page.getByTestId('contactName');
  readonly contactEmailInput = this.page.getByTestId('contactEmail');
  readonly pdfFile = this.page.getByRole('checkbox', { name: 'PDF', exact: true });
  readonly powerPointFile = this.page.getByRole('checkbox', { name: 'PowerPoint (editable)', exact: true });
  readonly lockNote = this.page.getByText(/Continue creates these files and saves them to this proposal version/);
  readonly coverPreview = this.page.getByTestId('previewPage_1');
  readonly uncheckedBoxes = this.page.getByRole('checkbox', { checked: false });

  /** The document sections, in their default order. */
  static readonly SECTIONS = [
    'Cover', 'Your Options at a Glance', 'Bundle Details', 'Bundle Pricing by Member', 'Major Medical Plan Designs', 'Monthly Pricing by Member',
    'MEC Plan Designs', 'Member Programs', 'Voluntary Benefits', 'Why L&S Trust', 'Next Steps',
  ];

  name(): string {
    return 'Proposal Document Page';
  }

  path(): string {
    return 'proposal-document';
  }

  section(name: string): Locator {
    return this.page.getByRole('checkbox', { name, exact: true });
  }
}

/** Step 6: Review & Send (/proposals/review-and-send/<id>). */
@webPage
export class ReviewAndSendPage extends ProposalStepPage {
  readonly toChips = this.page.getByTestId('sendToChip');
  readonly ccChips = this.page.getByTestId('sendCcChip');
  readonly subjectInput = this.page.getByTestId('sendSubject');
  readonly messageInput = this.page.getByTestId('sendMessage');
  readonly attachPdf = this.page.getByRole('checkbox', { name: /^Attach the PDF/ });
  readonly attachPowerPoint = this.page.getByRole('checkbox', { name: /^Attach the PowerPoint/ });
  readonly pdfFile = this.page.getByTestId('reviewFile_pdf');
  readonly powerPointFile = this.page.getByTestId('reviewFile_pptx');
  readonly nothingSentYet = this.page.getByText('Nothing has been sent for this version yet.', { exact: true });
  readonly sendProposalButton = this.page.getByRole('button', { name: 'Send Proposal', exact: true });
  readonly sentHeading = this.page.getByTestId('proposalSent');
  readonly summaryProspect = this.page.getByTestId('reviewSummary_Prospect');
  readonly summaryEffectiveDate = this.page.getByTestId('reviewSummary_Effective Date');
  readonly summaryValidUntil = this.page.getByTestId('reviewSummary_Valid Until');
  readonly summaryMembersQuoted = this.page.getByTestId('reviewSummary_Members Quoted');
  readonly summaryGroupTotal = this.page.getByTestId('reviewSummary_Major Medical Group Total');
  readonly summaryTemplate = this.page.getByTestId('reviewSummary_Template');

  name(): string {
    return 'Review And Send Page';
  }

  path(): string {
    return 'review-and-send';
  }

  /** A value of the Proposal Summary, e.g. summary("Members Quoted"). */
  summary(term: string): Locator {
    return this.page.getByTestId(`reviewSummary_${term}`);
  }
}

/** Proposal Details (/proposals/view/<id>). */
@webPage
export class ProposalDetailsPage extends BasePage {
  readonly groupName = this.page.getByTestId('proposalGroupName');
  readonly status = this.page.getByTestId('proposalStatus');
  readonly effective = this.page.getByTestId('proposalMeta_effective');
  readonly version = this.page.getByTestId('proposalMeta_version');
  readonly downloadPdfButton = this.page.getByTestId('downloadPdf');
  readonly downloadPowerPointButton = this.page.getByTestId('downloadPpt');
  readonly editAndRequoteButton = this.page.getByTestId('editAndRequote');
  readonly versions = this.page.getByTestId('proposalVersions');
  readonly emailHistory = this.page.getByTestId('proposalDeliveries');
  readonly firstEmail = this.page.getByTestId('proposalDelivery_0');
  readonly agentDetail = this.page.getByTestId('proposalDetail_Agent');
  readonly agencyDetail = this.page.getByTestId('proposalDetail_Agency');
  readonly proposalNumberDetail = this.page.getByTestId('proposalDetail_Proposal Number');
  readonly prospectContactDetail = this.page.getByTestId('proposalDetail_Prospect Contact');
  readonly effectiveDateDetail = this.page.getByTestId('proposalDetail_Effective Date');
  readonly validUntilDetail = this.page.getByTestId('proposalDetail_Valid Until');
  readonly membersQuotedDetail = this.page.getByTestId('proposalDetail_Members Quoted');
  readonly lowestMonthlyTotalDetail = this.page.getByTestId('proposalDetail_Lowest Monthly Total');

  name(): string {
    return 'Proposal Details Page';
  }

  async open(proposalId: string): Promise<void> {
    await this.page.goto(`/proposals/view/${proposalId}`);
    await this.groupName.waitFor({ timeout: 60000 });
  }

  /** A value under Proposal Information, e.g. detail("Proposal Number"). */
  detail(label: string): Locator {
    return this.page.getByTestId(`proposalDetail_${label}`);
  }
}
