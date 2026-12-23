import { Locator } from '@playwright/test';
import { webPage } from '../../../main/web-page';
import { BasePage } from './base-page';

/** Public website of an agent: /<website suffix>. */
@webPage
export class AgentLandingPage extends BasePage {
  readonly headline = this.page.getByRole('heading', { level: 1 });
  readonly getQuoteLinks = this.page.getByRole('link', { name: /get a quote|start a quote|enroll now/i });
  readonly memberLoginLink = this.page.getByRole('link', { name: 'Member login', exact: true }).first();

  name(): string {
    return 'Agent Landing Page';
  }

  async open(suffix: string): Promise<void> {
    await this.page.goto(`/${suffix}`);
    await this.memberLoginLink.waitFor({ timeout: 60000 });
  }
}

/** Consumer enrollment step 1: quote (/<suffix>/enroll). */
@webPage
export class EnrollQuotePage extends BasePage {
  readonly heading = this.page.getByText('See your price in about one minute.', { exact: true });
  readonly zipInput = this.page.locator('#q-zip');
  readonly dateOfBirthInput = this.page.locator('#q-dob');
  readonly genderGroup = this.page.locator('[role="radiogroup"][aria-labelledby="q-sex-label"]');
  readonly coverGroup = this.page.locator('[role="radiogroup"][aria-labelledby="q-tier-label"]');
  readonly showPlansButton = this.page.getByRole('button', { name: 'Show my plans and prices', exact: true });
  readonly signInButton = this.page.getByRole('button', { name: /Already a member\?\s*Sign in/ });

  name(): string {
    return 'Enroll Quote Page';
  }

  async open(suffix: string): Promise<void> {
    await this.page.goto(`/${suffix}/enroll`);
    await this.zipInput.waitFor({ timeout: 60000 });
  }

  /** Validation message under a question: zip, dob, sex or tier. */
  questionError(question: 'zip' | 'dob' | 'sex' | 'tier'): Locator {
    return this.page.locator(`#q-${question}-error`);
  }

  async getQuote(q: { zipCode: string; dateOfBirth: string; gender: string; cover: string }): Promise<void> {
    await this.zipInput.fill(q.zipCode);
    await this.dateOfBirthInput.fill(q.dateOfBirth);
    await this.genderGroup.getByRole('radio', { name: q.gender, exact: true }).click();
    await this.coverGroup.getByRole('radio', { name: new RegExp(`^${q.cover}`) }).click();
    await this.showPlansButton.click();
  }
}

/** Consumer enrollment step 2: choose coverage (/<suffix>/enroll/coverage). */
@webPage
export class EnrollCoveragePage extends BasePage {
  readonly quoteSummary = this.page.locator('dl').first();
  readonly changeQuoteButton = this.page.getByRole('button', { name: 'Change these', exact: true });
  readonly bundleHeading = this.page.locator('#q-bundle');
  readonly bundles = this.page.locator('ul[aria-labelledby="q-bundle"] > li');
  readonly costSummary = this.page.locator('aside[aria-labelledby="cost-summary-title"]');
  readonly continueButton = this.costSummary.getByRole('button', { name: 'Continue', exact: true });

  name(): string {
    return 'Enroll Coverage Page';
  }

  /** Product section (Add-On, Dental, Vision, ...). */
  productSection(product: string): Locator {
    return this.page.locator('section[aria-labelledby^="pkg-"]').filter({ has: this.page.getByRole('heading', { name: product, exact: true }) });
  }

  quoteValue(term: string): Locator {
    return this.quoteSummary.locator('div').filter({ has: this.page.locator('dt', { hasText: term }) }).locator('dd');
  }

  async choosePlan(plan: string): Promise<void> {
    await this.page.getByRole('button', { name: `Choose this: ${plan}`, exact: true }).first().click();
  }

  chosenPlan(plan: string): Locator {
    return this.costSummary.locator('li').filter({ hasText: plan });
  }
}

/** Consumer enrollment step 3: account (/<suffix>/enroll/account). */
@webPage
export class EnrollAccountPage extends BasePage {
  readonly heading = this.page.getByRole('heading', { name: 'Let us save your plans.', exact: true });
  readonly firstNameInput = this.page.locator('#a-first');
  readonly middleNameInput = this.page.locator('#a-middle');
  readonly lastNameInput = this.page.locator('#a-last');
  readonly emailInput = this.page.locator('#a-email');
  readonly mobilePhoneInput = this.page.locator('#a-phone');
  readonly emailMeMyCodeButton = this.page.getByRole('button', { name: 'Email me my code', exact: true });
  readonly backButton = this.page.getByRole('button', { name: 'Back', exact: true });

  name(): string {
    return 'Enroll Account Page';
  }

  async enterAccount(c: { firstName: string; lastName: string; email: string; mobilePhone: string }): Promise<void> {
    await this.firstNameInput.fill(c.firstName);
    await this.lastNameInput.fill(c.lastName);
    await this.emailInput.fill(c.email);
    await this.mobilePhoneInput.fill(c.mobilePhone);
  }
}

/** Consumer enrollment: confirm the email and create the password (/<suffix>/enroll/email-code). */
@webPage
export class EnrollEmailCodePage extends BasePage {
  readonly heading = this.page.getByRole('heading', { name: 'Check your email.', exact: true });
  readonly codeInput = this.page.locator('#v-code');
  readonly passwordInput = this.page.locator('#v-password');
  readonly sendNewCodeButton = this.page.getByRole('button', { name: 'Send me a new code', exact: true });
  readonly useDifferentEmailButton = this.page.getByRole('button', { name: 'Use a different email', exact: true });
  readonly continueButton = this.page.getByRole('button', { name: 'Continue', exact: true });

  name(): string {
    return 'Enroll Email Code Page';
  }
}

/** Consumer enrollment: details and family (/<suffix>/enroll/details). */
@webPage
export class EnrollDetailsPage extends BasePage {
  readonly heading = this.page.getByRole('heading', { name: /^A few details about you/ });
  readonly ssnInput = this.page.locator('#d-ssn');
  // Required-field labels end with " *", so match on the start of the label.
  readonly streetInput = this.page.getByLabel(/^Street address/);
  readonly cityInput = this.page.getByLabel(/^City\b/);
  readonly zipInput = this.page.getByLabel(/^ZIP code/);
  readonly saveAndContinueButton = this.page.getByRole('button', { name: 'Save and continue', exact: true });

  name(): string {
    return 'Enroll Details Page';
  }

  /** Picks an option by the start of its text, e.g. "Single". */
  async answer(questionId: 'd-sex' | 'd-marital' | 'd-mec' | 'd-citizen', option: string): Promise<void> {
    const question = this.page.locator(`#${questionId}, [aria-labelledby="${questionId}-label"]`).first();
    const startsWith = new RegExp(`^${option.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
    await question.getByRole('radio', { name: startsWith }).or(question.getByText(startsWith)).first().click();
  }

  async enterAddress(street: string, city: string, zipCode: string): Promise<void> {
    await this.streetInput.fill(street);
    const suggestion = this.page.getByRole('option').first();
    if (await suggestion.isVisible({ timeout: 5000 }).catch(() => false)) await suggestion.click();
    if (!(await this.cityInput.inputValue())) await this.cityInput.fill(city);
    if (!(await this.zipInput.inputValue())) await this.zipInput.fill(zipCode);
  }
}

/** Member login on the agent's website: /<website suffix>/login. */
@webPage
export class MemberLoginPage extends BasePage {
  readonly emailInput = this.page.locator('#username');
  readonly passwordInput = this.page.locator('#password');
  readonly signInButton = this.page.getByRole('button', { name: /sign in/i }).first();
  readonly signedInMarker = this.page.getByRole('button', { name: 'Sign out', exact: true });
  readonly signOutButton = this.signedInMarker;
  readonly signedInBox = this.page.locator('div').filter({ has: this.page.getByText('Signed in', { exact: true }) }).filter({ has: this.signedInMarker }).last();
  readonly myAccountNavigation = this.page.getByRole('navigation', { name: 'My account' });
  readonly welcomeBackHeading = this.page.getByRole('heading', { name: 'Welcome back.', exact: true });

  name(): string {
    return 'Member Login Page';
  }

  async signIn(suffix: string, email: string, password: string): Promise<void> {
    await this.page.goto(`/${suffix}/login`);
    await this.emailInput.fill(email);
    await this.passwordInput.pressSequentially(password);
    await this.signInButton.click();
    await this.page.getByRole('button', { name: 'Sign out' }).waitFor({ timeout: 60000 });
  }
}

/** Enrollment step 5: /<suffix>/enroll/review. */
@webPage
export class EnrollReviewPage extends BasePage {
  readonly heading = this.page.getByRole('heading', { name: 'Please check everything once.', exact: true });
  readonly plans = this.page.getByRole('main').getByRole('list').nth(0);
  readonly coveredPeople = this.page.getByRole('main').getByRole('list').nth(1);
  readonly coverageStart = this.page.getByText(/^Coverage starts /);
  readonly yourDetails = this.page.getByRole('heading', { name: 'Your details', exact: true });
  readonly changeButtons = this.page.getByRole('button', { name: 'Change', exact: true });
  readonly continueButton = this.page.getByRole('button', { name: 'Everything is correct. Continue', exact: true });

  name(): string {
    return 'Enroll Review Page';
  }

  async open(suffix: string): Promise<void> {
    await this.page.goto(`/${suffix}/enroll/review`);
    await this.heading.waitFor({ timeout: 60000 });
  }

  detail(term: string): Locator {
    return this.page.getByRole('term').filter({ hasText: new RegExp(`^${term}$`) }).locator('xpath=following-sibling::*[1]');
  }
}

/** Enrollment step 6: /<suffix>/enroll/sign. */
@webPage
export class EnrollSignPage extends BasePage {
  readonly heading = this.page.getByRole('heading', { name: 'Read and sign.', exact: true });
  readonly agreementButtons = this.page.getByRole('button', { name: /^Read and accept / });
  readonly dialog = this.page.getByRole('dialog');
  readonly acceptButton = this.dialog.getByRole('button', { name: 'I accept', exact: true });
  readonly signatureInput = this.page.getByRole('textbox', { name: /^Type your full name exactly like this/ });
  readonly signButton = this.page.getByRole('button', { name: 'Sign and continue to payment', exact: true });

  name(): string {
    return 'Enroll Sign Page';
  }
}

/** Enrollment step 7: /<suffix>/enroll/pay. Card fields are Stripe frames. */
@webPage
export class EnrollPayPage extends BasePage {
  readonly heading = this.page.getByRole('heading', { name: /: payment\.$/ });
  readonly cardNumberInput = this.page.frameLocator('iframe[title="Secure card number input frame"]').locator('input[name="cardnumber"]');
  readonly cardExpiryInput = this.page.frameLocator('iframe[title="Secure expiration date input frame"]').locator('input[name="exp-date"]');
  readonly cardCvcInput = this.page.frameLocator('iframe[title="Secure CVC input frame"]').locator('input[name="cvc"]');
  readonly saveCardButton = this.page.getByRole('button', { name: 'Save card', exact: true });
  readonly payButton = this.page.getByRole('button', { name: /^Pay \$[\d.]+ to L&S Trust$/ });
  readonly dueToday = this.page.getByText('Due today', { exact: true }).locator('xpath=following-sibling::*[1]');
  readonly successDialog = this.page.getByRole('dialog', { name: 'Payment successful' });
  readonly finishButton = this.successDialog.getByRole('button', { name: 'Finish my enrollment', exact: true });

  name(): string {
    return 'Enroll Pay Page';
  }
}

/** Shown once the enrollment is paid: /<suffix>/enroll/enrolled. */
@webPage
export class EnrollConfirmationPage extends BasePage {
  readonly heading = this.page.getByRole('heading', { level: 1 });
  readonly summary = this.heading.locator('xpath=following-sibling::p[1]');
  readonly tracker = this.page.getByRole('heading', { name: 'Track your enrollment', exact: true }).locator('xpath=following-sibling::*[1]');
  readonly idCard = this.page.getByRole('heading', { name: 'Your L&S Trust ID card', exact: true }).locator('xpath=../..');

  name(): string {
    return 'Enroll Confirmation Page';
  }

  trackerItem(title: string): Locator {
    return this.tracker.getByRole('listitem').filter({ hasText: title });
  }
}

/** Portal Admin: Consumers > Individual Enrollments (/individual/manage-individual-accounts). */
@webPage
export class IndividualEnrollmentsPage extends BasePage {
  readonly tableCard = this.page.getByTestId('tableCard');
  readonly filtersButton = this.page.getByRole('button', { name: 'Filters', exact: true });
  readonly searchInput = this.page.locator('#search');

  name(): string {
    return 'Individual Enrollments Page';
  }

  async open(): Promise<void> {
    await this.page.goto('/individual/manage-individual-accounts');
    await this.page.getByText(/Displaying\s.*\sresults/).first().waitFor({ timeout: 60000 });
  }

  /** Filters the queue by "Applicant Name or Email". */
  async search(text: string): Promise<void> {
    if (!(await this.searchInput.isVisible().catch(() => false))) await this.filtersButton.click();
    await this.searchInput.fill(text);
    await this.searchInput.press('Enter');
  }

  enrollmentRow(applicantEmail: string): Locator {
    return this.page.locator('tbody tr').filter({ hasText: applicantEmail });
  }
}

/** Header and progress shown on every enrollment step once the consumer has an account. */
@webPage
export class EnrollShell extends BasePage {
  readonly signedInBox = this.page.locator('div').filter({ has: this.page.getByText('Signed in', { exact: true }) })
    .filter({ has: this.page.getByRole('button', { name: 'Sign out' }) }).last();
  readonly signOutButton = this.page.getByRole('button', { name: 'Sign out' });
  /** The progress bar, labelled with the current step, e.g. "Step 6 of 7: Sign". */
  readonly progress = this.page.getByRole('list', { name: /^Step \d+ of \d+:/ });
  readonly answersSaved = this.page.getByText('Your answers are saved as you go', { exact: true }).filter({ visible: true }).first();

  name(): string {
    return 'Enroll Shell';
  }
}
