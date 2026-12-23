@regression @groupAccount
Feature: Hybrid Group Account - what the Group Admin sees after set-up
  Group Admin checks My Account for the group set up in Group Onboarding.
  Runs after Group Onboarding.

  Background:
    Given "group-onboarding.setupCompleted" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Group Account Page"
    When "MY ACCOUNT LINK" is clicked until the page URL contains "/view-account/{data:group-onboarding.groupId}"
    Then "ENROLLMENT JOURNEY" is visible

  @smoke @groupAdmin
  Scenario: My Account shows the onboarded group with its group ID, effective date, agent and plan year
    Then "{data:group-onboarding.groupName}" is contained in the text of "ACCOUNT NAME"
    And "enrolling" is displayed in "ACCOUNT STATUS"
    And "Group ID" is contained in the text of "GROUP NUMBER"
    And "GROUP NUMBER" contains a number
    And "{data:group-onboarding.effectiveDate|MMM D, YYYY}" is contained in the text of "EFFECTIVE DATE"
    And "Fernandez, Dolan" is contained in the text of "AGENT"
    And "{data:group-onboarding.effectiveDate|MMM D, YYYY} – {DAY0_OF_MONTH+14|MMM D, YYYY}" is contained in the text of "PLAN YEAR"

  @groupAdmin
  Scenario: The enrollment journey shows the census and the open enrollment start done and the dates still to come
    Then "2 of 4 milestones complete" is contained in the text of "ENROLLMENT JOURNEY"
    And "50%" is contained in the text of "ENROLLMENT JOURNEY"
    And the number of "COMPLETED MILESTONES" is 2
    And item 1 of "COMPLETED MILESTONES" contains "Member Census Uploaded"
    And item 1 of "COMPLETED MILESTONES" contains "{data:group-onboarding.censusUploadedAt|DD MMMM YYYY}"
    And item 2 of "COMPLETED MILESTONES" contains "Open Enrollment Starts"
    And item 2 of "COMPLETED MILESTONES" contains "{data:group-onboarding.openEnrollmentStart|DD MMMM YYYY}"
    And the number of "UPCOMING MILESTONES" is 2
    And item 1 of "UPCOMING MILESTONES" contains "Open Enrollment Ends"
    And item 1 of "UPCOMING MILESTONES" contains "{data:group-onboarding.openEnrollmentEnd|DD MMMM YYYY}"
    And item 2 of "UPCOMING MILESTONES" contains "Plan Effective Date"
    And item 2 of "UPCOMING MILESTONES" contains "{data:group-onboarding.effectiveDate|DD MMMM YYYY}"

  @groupAdmin
  Scenario: Account Details show the company, the Group Administrator and the Broker of Record
    Then the page shows the text "{data:group-onboarding.groupName}"
    And "410 Abercorn St, Savannah, GA 31401" is contained in the text of "BUSINESS ADDRESS"
    And "410 Abercorn St, Savannah, GA 31401" is contained in the text of "MAILING ADDRESS"
    And "(912) 555-2390" is contained in the text of "COMPANY PHONE"
    And "Corporation" is contained in the text of "ORGANIZATION TYPE"
    And "**-***{RUN_DIGITS:4}" is contained in the text of "FEDERAL TAX ID"
    And "Portal" is contained in the text of "ENROLLMENT METHOD"
    When the part of the text of "GROUP NUMBER" matching "W[0-9]+" is stored as "groupAccount.groupNumber"
    Then "{data:groupAccount.groupNumber}" is contained in the text of "GROUP ID DETAIL"
    And "Laura Whitfield" is contained in the text of "GROUP ADMIN NAME"
    And the page shows the text "Office Manager"
    And the page shows the text "{data:group-onboarding.gaEmail}"
    And the page shows the text "(912) 555-2390"
    And "Dolan Fernandez" is contained in the text of "BROKER AGENT NAME"

  @groupAdmin
  Scenario: Members lists the census members, new from the effective date
    When "MEMBERS TAB" is clicked
    Then the page shows the text "2 Total"
    And the item of "TABLE ROWS" with the text "Bennett, Olivia" contains "All Members"
    And the item of "TABLE ROWS" with the text "Bennett, Olivia" contains "New"
    And the item of "TABLE ROWS" with the text "Bennett, Olivia" contains "{data:group-onboarding.effectiveDate}"
    And the item of "TABLE ROWS" with the text "Reid, Marcus" contains "All Members"
    And the item of "TABLE ROWS" with the text "Reid, Marcus" contains "New"
    And the item of "TABLE ROWS" with the text "Reid, Marcus" contains "{data:group-onboarding.effectiveDate}"
    And "ADD MEMBER MANUALLY BUTTON" is visible
    And "ADD MEMBERS FROM FILE BUTTON" is visible

  @groupAdmin
  Scenario: Emails lists the set-up emails sent to the Group Admin
    When "EMAILS TAB" is clicked
    Then the item of "TABLE ROWS" with the text "It's Time: Set Up Your Group Account Now" contains "Sent"
    And the item of "TABLE ROWS" with the text "It's Time: Set Up Your Group Account Now" contains "{data:group-onboarding.groupCreatedAt|MM/DD/YYYY}"
    And the item of "TABLE ROWS" with the text "Your Group Setup Is Complete" contains "Sent"
    And the item of "TABLE ROWS" with the text "Your Group Setup Is Complete" contains "{data:group-onboarding.setupCompletedAt|MM/DD/YYYY}"

  @groupAdmin
  Scenario: Email Settings offer sending the enrollment emails from the Group Admin's own address
    When "EMAIL SETTINGS TAB" is clicked
    Then "Send enrollment emails from your own address?" is contained in the text of "SENDER EMAIL SETUP"
    And "Emails will be sent from {data:group-onboarding.gaEmail}" is contained in the text of "SENDER EMAIL SETUP"
    And "free addresses such as Gmail cannot be used" is contained in the text of "SENDER EMAIL SETUP"
    And "SENDER NAME INPUT" is editable
    And "USE MY EMAIL BUTTON" is enabled
