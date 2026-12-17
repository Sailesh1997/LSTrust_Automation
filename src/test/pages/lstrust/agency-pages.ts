import { Locator } from '@playwright/test';
import { webPage } from '../../../main/web-page';
import { BasePage } from './base-page';

/** Principal agent: Invite Agency (/agency/invite). The invited agency becomes a downline of the agent's agency. */
@webPage
export class InviteAgencyPage extends BasePage {
  readonly pageDescription = this.page.getByText('Invite another agency to join the platform. Its principal agent will get an email with a link to complete agency onboarding.', { exact: true });
  readonly agencyNameInput = this.page.locator('#agencyName');
  readonly agencyNpnInput = this.page.locator('#agencyNpn');
  readonly principalFirstNameInput = this.page.locator('#principalFirstName');
  readonly principalLastNameInput = this.page.locator('#principalLastName');
  readonly principalEmailInput = this.page.locator('#principalEmail');
  readonly downlineNote = this.page.getByTestId('inviteRecordedBy');
  readonly sendInvitationButton = this.page.getByTestId('sendAgencyInvite');
  readonly viewInvitedAgenciesButton = this.page.getByTestId('viewInvitedAgencies');

  /** Field label -> input id (also used by errorAt_<id> and the required marker). */
  static readonly FIELDS: Record<string, string> = {
    'Agency Name': 'agencyName',
    'Agency National Producer Number (NPN)': 'agencyNpn',
    'First Name': 'principalFirstName',
    'Last Name': 'principalLastName',
    'Email Address': 'principalEmail',
  };

  name(): string {
    return 'Invite Agency Page';
  }

  async open(): Promise<void> {
    await this.page.goto('/agency/invite');
    await this.agencyNameInput.waitFor({ timeout: 60000 });
  }

  input(field: string): Locator {
    const id = InviteAgencyPage.FIELDS[field];
    if (!id) throw new Error(`Unknown Invite Agency field "${field}"`);
    return this.page.locator(`#${id}`);
  }

  async fillInvitation(a: { agencyName: string; agencyNpn?: string; principal: { firstName: string; lastName: string; email: string } }): Promise<void> {
    await this.agencyNameInput.fill(a.agencyName);
    if (a.agencyNpn) await this.agencyNpnInput.fill(a.agencyNpn);
    await this.principalFirstNameInput.fill(a.principal.firstName);
    await this.principalLastNameInput.fill(a.principal.lastName);
    await this.principalEmailInput.fill(a.principal.email);
    await this.principalEmailInput.press('Tab');
  }
}

/** Principal agent: Invited Agencies (/agency/invited). */
@webPage
export class InvitedAgenciesPage extends BasePage {
  readonly pageDescription = this.page.getByText('Agencies your agency has invited to the platform, and where each one is in onboarding.', { exact: true });
  readonly inviteAgencyButton = this.page.getByTestId('inviteAgency');
  readonly table = this.page.getByTestId('tableCard');

  name(): string {
    return 'Invited Agencies Page';
  }

  async open(): Promise<void> {
    await this.page.goto('/agency/invited');
    await this.page.getByText(/Displaying\s.*\sresults|No results/i).first().waitFor({ timeout: 60000 });
  }

  agencyRow(agencyName: string): Locator {
    return this.table.locator('tbody tr').filter({ hasText: agencyName });
  }
}
