import { webPage } from '../../../main/web-page';
import { BasePage } from './base-page';

/** Contact Us (/contact-us). */
@webPage
export class ContactUsPage extends BasePage {
  readonly heading = this.page.getByRole('heading', { name: "We're here to help", level: 1 });
  readonly intro = this.page.getByText(/^Email the L&S Trust support team/);
  readonly getInTouchHeading = this.page.getByRole('heading', { name: 'Get in touch', level: 2 });
  readonly officeHeading = this.page.getByRole('heading', { name: 'Office', level: 2 });
  readonly pageContent = this.page.locator('body');
  readonly emailSupportLink = this.page.getByRole('link', { name: 'Email support', exact: true });
  readonly supportEmailLink = this.page.getByRole('link', { name: 'support@lstrust.com', exact: true });
  readonly websiteLink = this.page.getByRole('link', { name: 'www.lstrust.com', exact: true });
  readonly copyEmailButton = this.page.getByRole('button', { name: 'Copy support@lstrust.com', exact: true });
  readonly copyWebsiteButton = this.page.getByRole('button', { name: 'Copy www.lstrust.com', exact: true });
  readonly copyAddressButton = this.page.getByRole('button', { name: 'Copy L&S Trust, 5641 NW 39th Ave, Boca Raton, FL 33496', exact: true });
  readonly copyHoursButton = this.page.getByRole('button', { name: /^Copy Monday/ });

  name(): string {
    return 'Contact Us Page';
  }
}
