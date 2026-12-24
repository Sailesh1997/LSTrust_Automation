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
  readonly agencyNameLabel = this.page.locator('label[for="agencyName"]');
  readonly agencyNpnLabel = this.page.locator('label[for="agencyNpn"]');
  readonly principalFirstNameLabel = this.page.locator('label[for="principalFirstName"]');
  readonly principalLastNameLabel = this.page.locator('label[for="principalLastName"]');
  readonly principalEmailLabel = this.page.locator('label[for="principalEmail"]');
  readonly agencyNameRequiredMarker = this.requiredMarker('agencyName');
  readonly agencyNpnRequiredMarker = this.requiredMarker('agencyNpn');
  readonly principalFirstNameRequiredMarker = this.requiredMarker('principalFirstName');
  readonly principalLastNameRequiredMarker = this.requiredMarker('principalLastName');
  readonly principalEmailRequiredMarker = this.requiredMarker('principalEmail');
  readonly agencyNameError = this.fieldError('agencyName');
  readonly agencyNpnError = this.fieldError('agencyNpn');
  readonly principalFirstNameError = this.fieldError('principalFirstName');
  readonly principalLastNameError = this.fieldError('principalLastName');
  readonly principalEmailError = this.fieldError('principalEmail');
  readonly sentMessage = this.page.getByText(/invitation (has been |was )?sent/i).first();

  name(): string {
    return 'Invite Agency Page';
  }

}

/** Principal agent: Invited Agencies (/agency/invited). */
@webPage
export class InvitedAgenciesPage extends BasePage {
  readonly pageDescription = this.page.getByText('Agencies your agency has invited to the platform, and where each one is in onboarding.', { exact: true });
  readonly inviteAgencyButton = this.page.getByTestId('inviteAgency');
  readonly table = this.page.getByTestId('tableCard');
  readonly agencyRows = this.table.locator('tbody tr');

  name(): string {
    return 'Invited Agencies Page';
  }

}
