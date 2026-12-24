@regression @contactUs
Feature: Contact Us - how to reach the L&S Trust support team
  Contact Us shows the support email, website, office address and business hours, each with a Copy button.
  The same page for the agent, Group Admin and Auditor is checked in Sanity.

  Background:
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    And the browser is on the "Portal Shell"
    When "CONTACT US MENU LINK" is clicked until the page URL contains "/contact-us"
    And the browser is on the "Contact Us Page"

  @smoke @portalAdmin
  Scenario: Contact Us shows the support email, website, office and business hours
    Then "HEADING" is visible within 60 seconds
    And "Monday to Friday, 8:00 AM to 6:00 PM Eastern Time" is contained in the text of "INTRO"
    And "GET IN TOUCH HEADING" is visible
    And "OFFICE HEADING" is visible
    And the following texts are displayed in "PAGE CONTENT":
      | text                         |
      | Email support                |
      | support@lstrust.com          |
      | Website                      |
      | www.lstrust.com              |
      | Mailing address              |
      | 5641 NW 39th Ave             |
      | Boca Raton, FL 33496         |
      | Business hours               |
      | 8:00 AM                      |
      | 6:00 PM Eastern Time (ET)    |
      | Closed on all federal holidays |
    And a screenshot "contact us" is attached

  @portalAdmin
  Scenario: The support email and website links open the right addresses
    Then "EMAIL SUPPORT LINK" has the attribute "href" set to "mailto:support@lstrust.com"
    And "SUPPORT EMAIL LINK" has the attribute "href" set to "mailto:support@lstrust.com"
    And "WEBSITE LINK" has the attribute "href" set to "https://www.lstrust.com"

  @portalAdmin
  Scenario: Copy puts the support email on the clipboard
    When "COPY EMAIL BUTTON" is clicked
    Then the clipboard contains "support@lstrust.com"

  @portalAdmin
  Scenario: Copy puts the website on the clipboard
    When "COPY WEBSITE BUTTON" is clicked
    Then the clipboard contains "www.lstrust.com"

  @portalAdmin
  Scenario: Copy puts the office address on the clipboard
    When "COPY ADDRESS BUTTON" is clicked
    Then the clipboard contains "L&S Trust, 5641 NW 39th Ave, Boca Raton, FL 33496"

  @portalAdmin
  Scenario: Copy puts the business hours on the clipboard
    When "COPY HOURS BUTTON" is clicked
    Then the clipboard contains "6:00 PM Eastern Time (ET), Closed on all federal holidays"
