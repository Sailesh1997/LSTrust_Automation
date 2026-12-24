@regression @e2eOnboarding
Feature: End-to-end onboarding - Producer, Agency, Group and Consumer
  Full chain in one run: Producer -> Agency -> Group -> Consumer.
  Each scenario uses the data created by the scenarios before it.
  The agent's last name carries the run letters, so the agent of this run is the only one with that name.

  # ==================== 1. Producer ====================

  @smoke @portalAdmin
  Scenario: Portal Admin adds a principal agent and sends the invitation to onboard
    Given "e2e-onboarding.agentEmail" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "ADD AGENT BUTTON" is clicked until the page URL contains "/agentflow"
    And the browser is on the "Agent Information Page"
    And "PRINCIPAL AGENT YES" is checked
    And these values are entered:
      | element              | value                      |
      | NPN INPUT            | 94{RUN_DIGITS}             |
      | FIRST NAME INPUT     | Adrian                     |
      | LAST NAME INPUT      | Vance{RUN_LETTERS}         |
      | DATE OF BIRTH INPUT  | 07/22/1983                 |
      | EMAIL INPUT          | {EMAIL:e2eagent{RUN}}      |
      | MOBILE PHONE INPUT   | 9125552450                 |
      | WEBSITE SUFFIX INPUT | adrian-vance-{RUN_LETTERS} |
      | ADDRESS1 INPUT       | 15 Bull St                 |
      | CITY INPUT           | Savannah                   |
    And "src/test/resources/test-files/agency-logo.png" is uploaded to "AGENT LOGO FILE INPUT"
    And "Georgia" is typed and chosen in "STATE SELECT"
    And "31401" is entered in "ZIP CODE INPUT"
    And "SAME AS BUSINESS ADDRESS" is checked
    And "LINE OF BUSINESS GROUP" is checked
    And "LINE OF BUSINESS INDIVIDUAL" is checked
    Then "Upload complete" is contained in the text of "AGENT LOGO UPLOAD"
    And "NPN INPUT" has the value "94{RUN_DIGITS}"
    And "LAST NAME INPUT" has the value "Vance{RUN_LETTERS}"
    And "EMAIL INPUT" has the value "{EMAIL:e2eagent{RUN}}"
    And "WEBSITE SUFFIX INPUT" has the value "adrian-vance-{RUN_LETTERS}"
    And "LINE OF BUSINESS GROUP" is marked as selected
    And "LINE OF BUSINESS INDIVIDUAL" is marked as selected
    And the number of "FIELD ERRORS" is 0
    When "SAVE AND SEND BUTTON" is clicked
    Then the page URL contains "/agentflow/invite-onboard-success"
    And "{EMAIL:e2eagent{RUN}}" is stored as "e2e-onboarding.agentEmail"
    And "adrian-vance-{RUN_LETTERS}" is stored as "e2e-onboarding.agentSuffix"
    And the browser is on the "Agent Invite Success Page"
    And "SUCCESS TITLE" is visible
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "RESULTS COUNT" is visible
    And "FILTERS BUTTON" is clicked until "AGENT NAME FILTER" is visible
    And "Vance{RUN_LETTERS}" is entered in "AGENT NAME FILTER"
    And "94{RUN_DIGITS}" is entered in "AGENT NPN FILTER"
    And the key "Enter" is pressed in "AGENT NPN FILTER"
    Then "NPN FILTER CHIP" is visible
    And the number of "AGENT ROWS" is 1
    And the item of "AGENT ROWS" with the text "94{RUN_DIGITS}" contains "invited"
    And an email with the subject "It's Time To Onboard: Start Now" is received by "{EMAIL:e2eagent{RUN}}"

  @principalAgent
  Scenario: The agent activates the account from the invitation
    Given "e2e-onboarding.agentEmail" was stored earlier in this run
    # The invitation link uses the agent's own website suffix, and works once, so a retry after the activation cannot start again
    And "e2e-onboarding.agentActivated" has not been stored yet in this run
    When the link with "/{data:e2e-onboarding.agentSuffix}/onboarding-invitation?" in the email with the subject "It's Time To Onboard: Start Now" to "{data:e2e-onboarding.agentEmail}" is opened
    And the browser is on the "Account Activation Page"
    And "SEND CODE BUTTON" is clicked
    And the page URL contains "/verification-code"
    And the code emailed to "{data:e2e-onboarding.agentEmail}" is entered in "CODE BOXES"
    And "VERIFY CODE BUTTON" is clicked
    And the page URL contains "/change-password"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "NEW PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "CONFIRM PASSWORD INPUT"
    And "PASSWORD SUBMIT BUTTON" is clicked
    Then the page URL contains "/agentflow/"
    And "true" is stored as "e2e-onboarding.agentActivated"
    And the last part of the page URL is stored as "e2e-onboarding.agentUid"
    And the browser is on the "Welcome Modal"
    When "CLOSE BUTTON" is clicked
    Then "MODAL" is not visible
    And the browser is on the "Agent Information Page"
    And "NPN INPUT" has the value "94{RUN_DIGITS}"
    And "FIRST NAME INPUT" has the value "Adrian"
    And "LAST NAME INPUT" has the value "Vance{RUN_LETTERS}"
    And "EMAIL INPUT" has the value "{data:e2e-onboarding.agentEmail}"
    And "WEBSITE SUFFIX INPUT" has the value "{data:e2e-onboarding.agentSuffix}"

  @portalAdmin @principalAgent
  Scenario: The agent completes the five onboarding steps and becomes Active
    Given "e2e-onboarding.agentActivated" was stored earlier in this run
    And "e2e-onboarding.agentOnboarded" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:e2e-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # Step 2: License and E&O
    When the browser opens "/agentflow/license/{data:e2e-onboarding.agentUid}"
    And the browser is on the "Agent License and E&O Page"
    And "ADD LICENSES BUTTON" is clicked
    And "RESIDENT RADIO" is checked
    And "Individual" is typed and chosen in "LICENSE ENTITY SELECT"
    And "Georgia" is typed and chosen in "LICENSE STATE SELECT"
    And "GE{RUN_DIGITS}" is entered in "LICENSE NUMBER INPUT"
    And "01-01-{YEAR}" is entered in "LICENSE EFFECTIVE DATE INPUT"
    And the key "Tab" is pressed in "LICENSE EFFECTIVE DATE INPUT"
    And "12-31-{YEAR+1}" is entered in "LICENSE EXPIRATION DATE INPUT"
    And the key "Tab" is pressed in "LICENSE EXPIRATION DATE INPUT"
    And "LICENSE NUMBER LABEL" is clicked
    And "DIALOG SAVE BUTTON" is clicked
    Then "LICENSE DIALOG" is not visible
    And the number of "LICENSE ROWS" is 1
    When "Harbor Mutual" is entered in "EO CARRIER NAME INPUT"
    And "EE{RUN_DIGITS}" is entered in "EO POLICY NUMBER INPUT"
    And "COVERAGE YES" is checked
    And "Adrian Vance{RUN_LETTERS}" is entered in "POLICYHOLDER INPUT"
    And "01-01-{YEAR}" is entered in "EO EFFECTIVE DATE INPUT"
    And the key "Tab" is pressed in "EO EFFECTIVE DATE INPUT"
    And "12-31-{YEAR+1}" is entered in "EO EXPIRATION DATE INPUT"
    And the key "Tab" is pressed in "EO EXPIRATION DATE INPUT"
    And "EO CARRIER NAME LABEL" is clicked
    And "src/test/resources/test-files/evidence-of-coverage.pdf" is uploaded to "EO DOCUMENTS FILE INPUT"
    And "Upload complete" is contained in the text of "EO DOCUMENTS UPLOAD"
    And "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/agency-information/{data:e2e-onboarding.agentUid}"
    # Step 3: Agency Information
    When the browser is on the "Agent Agency Information Page"
    And "Vance Benefit Group" is entered in "AGENCY NAME INPUT"
    And "STANDARD CATEGORY" is clicked
    And "src/test/resources/test-files/agency-logo.png" is uploaded to "AGENCY LOGO FILE INPUT"
    And "SAME AS PRINCIPAL AGENT" is checked
    And these values are entered:
      | element                      | value                     |
      | ACCOUNT HOLDER INPUT         | Adrian Vance{RUN_LETTERS} |
      | ROUTING NUMBER INPUT         | 110000000                 |
      | ACCOUNT NUMBER INPUT         | 000123456789              |
      | CONFIRM ACCOUNT NUMBER INPUT | 000123456789              |
    And "CHECKING ACCOUNT" is clicked
    And "W9 MANUAL" is clicked
    And "src/test/resources/test-files/w9-form.pdf" is uploaded to "W9 FILE INPUT"
    And "Upload complete" is contained in the text of "W9 UPLOAD"
    And "Upload complete" is contained in the text of "AGENCY LOGO UPLOAD"
    And "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/background/{data:e2e-onboarding.agentUid}"
    # Step 4: Background
    When the browser is on the "Agent Background Page"
    And "QUESTION1 NO ANSWER" is clicked
    And "QUESTION2 NO ANSWER" is clicked
    And "QUESTION3 NO ANSWER" is clicked
    And "QUESTION4 NO ANSWER" is clicked
    And "QUESTION5 NO ANSWER" is clicked
    And "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/terms-conditions/{data:e2e-onboarding.agentUid}"
    # Step 5: Terms & Conditions
    When the browser is on the "Agent Terms and Conditions Page"
    And "REVIEW ALL DOCUMENTS BUTTON" is clicked
    And the item "Corporate Agent Acknowledgement" is clicked in the list "DOCUMENT BUTTONS"
    And "DOCUMENTS DIALOG" is scrolled to the end
    And the item "Principal Agent Agreement" is clicked in the list "DOCUMENT BUTTONS"
    And "DOCUMENTS DIALOG" is scrolled to the end
    And "DONE REVIEWING BUTTON" is clicked
    And "REVIEWED LABEL" is clicked
    And "ACKNOWLEDGEMENT1" is clicked
    And "ACKNOWLEDGEMENT2" is clicked
    And "ACKNOWLEDGEMENT3" is clicked
    And "TYPE SIGNATURE OPTION" is clicked
    And "Adrian Vance{RUN_LETTERS}" is entered in "SIGNATURE NAME INPUT"
    And the key "Tab" is pressed in "SIGNATURE NAME INPUT"
    And "SUBMIT BUTTON" is clicked
    Then the page URL contains "/agentflow/congratulations/"
    And "true" is stored as "e2e-onboarding.agentOnboarded"
    And the browser is on the "Agent Onboarding Complete Page"
    And "CONGRATULATIONS" is visible
    # The Portal Admin sees the agent as Active
    Given the browser is on the "LS Trust Login Page"
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "RESULTS COUNT" is visible
    And "FILTERS BUTTON" is clicked until "AGENT NAME FILTER" is visible
    And "Vance{RUN_LETTERS}" is entered in "AGENT NAME FILTER"
    And "94{RUN_DIGITS}" is entered in "AGENT NPN FILTER"
    And the key "Enter" is pressed in "AGENT NPN FILTER"
    Then "NPN FILTER CHIP" is visible
    And the item of "AGENT ROWS" with the text "94{RUN_DIGITS}" contains "active"
    And the item of "AGENT ROWS" with the text "94{RUN_DIGITS}" contains "Vance Benefit Group"

  # ==================== 2. Agency ====================

  @principalAgent
  Scenario: Invite Agency shows the agency and principal agent fields
    Given "e2e-onboarding.agentOnboarded" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:e2e-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/agency/invite"
    And the browser is on the "Invite Agency Page"
    Then "PAGE DESCRIPTION" is visible
    And "AGENCY NAME INPUT" is editable
    And "AGENCY NPN INPUT" is editable
    And "PRINCIPAL FIRST NAME INPUT" is editable
    And "PRINCIPAL LAST NAME INPUT" is editable
    And "PRINCIPAL EMAIL INPUT" is editable
    And each element contains its text:
      | element                   | text                                  |
      | AGENCY NAME LABEL         | Agency Name                           |
      | AGENCY NPN LABEL          | Agency National Producer Number (NPN) |
      | PRINCIPAL FIRST NAME LABEL | First Name                           |
      | PRINCIPAL LAST NAME LABEL | Last Name                             |
      | PRINCIPAL EMAIL LABEL     | Email Address                         |
    And "AGENCY NAME REQUIRED MARKER" is visible
    And "PRINCIPAL FIRST NAME REQUIRED MARKER" is visible
    And "PRINCIPAL LAST NAME REQUIRED MARKER" is visible
    And "PRINCIPAL EMAIL REQUIRED MARKER" is visible
    And "AGENCY NPN REQUIRED MARKER" is not visible
    And "The invited agency becomes a downline of Vance Benefit Group" is contained in the text of "DOWNLINE NOTE"
    And "SEND INVITATION BUTTON" is disabled
    And "VIEW INVITED AGENCIES BUTTON" is enabled

  @principalAgent
  Scenario Outline: Invite Agency refuses "<value>" in <field>
    Given "e2e-onboarding.agentOnboarded" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:e2e-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/agency/invite"
    And the browser is on the "Invite Agency Page"
    # A value is typed first, so an empty field counts as touched
    And "x" is entered in "<field>"
    And "<value>" is entered in "<field>"
    And the key "Tab" is pressed in "<field>"
    Then "<message>" is displayed in "<error>"
    And "SEND INVITATION BUTTON" is disabled

    Examples:
      | field                      | value        | error                      | message                          |
      | AGENCY NAME INPUT          |              | AGENCY NAME ERROR          | Required                         |
      | AGENCY NPN INPUT           | 12ab         | AGENCY NPN ERROR           | Invalid National Producer Number |
      | PRINCIPAL FIRST NAME INPUT |              | PRINCIPAL FIRST NAME ERROR | Required                         |
      | PRINCIPAL LAST NAME INPUT  |              | PRINCIPAL LAST NAME ERROR  | Required                         |
      | PRINCIPAL EMAIL INPUT      |              | PRINCIPAL EMAIL ERROR      | Required                         |
      | PRINCIPAL EMAIL INPUT      | not-an-email | PRINCIPAL EMAIL ERROR      | Invalid email                    |

  @smoke @principalAgent
  Scenario: The agent invites a downline agency and tracks it in Invited Agencies
    Given "e2e-onboarding.agentOnboarded" was stored earlier in this run
    And "e2e-onboarding.agencyInvitedAt" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:e2e-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/agency/invite"
    And the browser is on the "Invite Agency Page"
    And these values are entered:
      | element                    | value                              |
      | AGENCY NAME INPUT          | Brightline Benefit Partners {RUN}  |
      | AGENCY NPN INPUT           | 95{RUN_DIGITS}                     |
      | PRINCIPAL FIRST NAME INPUT | Maya                               |
      | PRINCIPAL LAST NAME INPUT  | Okafor                             |
      | PRINCIPAL EMAIL INPUT      | {EMAIL:e2eagency{RUN}}             |
    And the key "Tab" is pressed in "PRINCIPAL EMAIL INPUT"
    And "SEND INVITATION BUTTON" is enabled
    And "{DATE+0}" is stored as "e2e-onboarding.agencyInvitedAt"
    And "SEND INVITATION BUTTON" is clicked
    Then "SENT MESSAGE" is visible
    When the browser opens "/agency/invited"
    And the browser is on the "Invited Agencies Page"
    Then the item of "AGENCY ROWS" with the text "Brightline Benefit Partners {RUN}" contains "NPN 95{RUN_DIGITS}"
    And the item of "AGENCY ROWS" with the text "Brightline Benefit Partners {RUN}" contains "Maya Okafor"
    And the item of "AGENCY ROWS" with the text "Brightline Benefit Partners {RUN}" contains "{EMAIL:e2eagency{RUN}}"
    And the item of "AGENCY ROWS" with the text "Brightline Benefit Partners {RUN}" contains "{DATE+0}"
    And the item of "AGENCY ROWS" with the text "Brightline Benefit Partners {RUN}" contains "Invited"
    And an email with the subject "It's Time To Onboard: Start Now" is received by "{EMAIL:e2eagency{RUN}}"

  # ==================== 3. Group ====================

  @smoke @portalAdmin
  Scenario: Portal Admin creates a Hybrid group sold by the agent of this run
    Given "e2e-onboarding.agentOnboarded" was stored earlier in this run
    And "e2e-onboarding.groupId" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/groups/add-account"
    And the browser is on the "Add Group Page"
    And "HYBRID CATEGORY" is checked
    And "Vance{RUN_LETTERS}, Adrian" is typed and chosen in "AGENT SELECT"
    And these values are entered:
      | element                     | value              |
      | EFFECTIVE DATE INPUT        | {FIRST_OF_MONTH+2} |
      | GROUP NAME INPUT            | Seaside Physio {RUN} |
      | ELIGIBLE MEMBER COUNT INPUT | 2                  |
      | ADDRESS1 INPUT              | 410 Abercorn St    |
    And the key "Tab" is pressed in "ADDRESS1 INPUT"
    And "Savannah" is entered in "CITY INPUT"
    And "Georgia" is typed and chosen in "STATE SELECT"
    And these values are entered:
      | element                      | value                  |
      | ZIP CODE INPUT               | 31401                  |
      | GROUP ADMIN FIRST NAME INPUT | Nina                   |
      | GROUP ADMIN LAST NAME INPUT  | Harlow                 |
      | GROUP ADMIN TITLE INPUT      | Practice Manager       |
      | GROUP ADMIN EMAIL INPUT      | {EMAIL:e2egadmin{RUN}} |
      | GROUP ADMIN PHONE INPUT      | 9125552390             |
    And the key "Tab" is pressed in "GROUP ADMIN PHONE INPUT"
    Then "Vance{RUN_LETTERS}, Adrian" is contained in the text of "AGENT SELECT"
    And "AGENCY INPUT" has the value "Vance Benefit Group"
    And "GROUP NAME INPUT" has the value "Seaside Physio {RUN}"
    And the number of "FIELD ERRORS" is 0
    When "SEND TO GROUP BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/invite-success/"
    And the last part of the page URL is stored as "e2e-onboarding.groupId"
    And the browser is on the "Group Invite Success Page"
    And "SUCCESS TITLE" is visible
    And "Seaside Physio {RUN}" is contained in the text of "ADDED MESSAGE"
    And "Nina Harlow" is contained in the text of "EMAIL SENT MESSAGE"
    When the browser opens "/view-account/{data:e2e-onboarding.groupId}"
    And the browser is on the "Group Account Page"
    Then "Seaside Physio {RUN}" is displayed in "ACCOUNT NAME"
    And "pending" is displayed in "ACCOUNT STATUS"
    And "{FIRST_OF_MONTH+2|MMM D, YYYY}" is contained in the text of "EFFECTIVE DATE"
    And "Vance{RUN_LETTERS}, Adrian" is contained in the text of "AGENT"
    And "Nina Harlow" is displayed in "GROUP ADMIN NAME"
    And an email with the subject "It's Time: Set Up Your Group Account Now" is received by "{EMAIL:e2egadmin{RUN}}"

  @groupAdmin
  Scenario: The Group Admin activates the account
    Given "e2e-onboarding.groupId" was stored earlier in this run
    And "e2e-onboarding.gaActivated" has not been stored yet in this run
    When the link with "/account-invitation?" in the email with the subject "It's Time: Set Up Your Group Account Now" to "{EMAIL:e2egadmin{RUN}}" is opened
    And the browser is on the "Account Activation Page"
    And "SEND CODE BUTTON" is clicked
    And the page URL contains "/verification-code"
    And the code emailed to "{EMAIL:e2egadmin{RUN}}" is entered in "CODE BOXES"
    And "VERIFY CODE BUTTON" is clicked
    And the page URL contains "/change-password"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "NEW PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "CONFIRM PASSWORD INPUT"
    And "PASSWORD SUBMIT BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/company-details/{data:e2e-onboarding.groupId}"
    And "true" is stored as "e2e-onboarding.gaActivated"
    And the browser is on the "Welcome Modal"
    When "CLOSE BUTTON" is clicked
    Then "MODAL" is not visible

  @portalAdmin @groupAdmin
  Scenario: The Group Admin completes the Hybrid set-up and the members are invited
    Given "e2e-onboarding.gaActivated" was stored earlier in this run
    And "e2e-onboarding.setupCompletedAt" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{EMAIL:e2egadmin{RUN}}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    And the Excel file "e2e-census-{RUN}.xlsx" with the sheet "Data File Template" is created with these rows:
      | First Name | Middle Name | Last Name | Birthdate  | Email Address            | Hire Date  | Sex    | Marital Status | Mobile Phone   | Alternate Phone | Employee ID | Employee SSN | Address 1       | Address 2 | City     | State | Zip Code |
      | Leo        |             | Marsh     | 03-09-1990 | {EMAIL:e2emember1-{RUN}} | 02-01-2022 | Male   | Single         | (912) 555-2411 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
      | Ruth       |             | Calder    | 12-01-1987 | {EMAIL:e2emember2-{RUN}} | 08-15-2021 | Female | Married        | (912) 555-2412 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
    # Company Details shows the group, its agent and agency as entered by the Portal Admin
    When the browser opens "/groups/hybrid/company-details/{data:e2e-onboarding.groupId}"
    And the browser is on the "Hybrid Company Details Page"
    Then "GROUP NAME INPUT" has the value "Seaside Physio {RUN}"
    And "Vance{RUN_LETTERS}, Adrian" is contained in the text of "AGENT SELECT"
    And "AGENCY INPUT" has the value "Vance Benefit Group"
    And "AGENCY INPUT" is disabled
    And "GROUP ADMIN EMAIL INPUT" is disabled
    When "SAME AS BUSINESS ADDRESS" is checked
    And "Corporation" is typed and chosen in "ORGANIZATION TYPE SELECT"
    And "EIN RADIO" is checked
    And "TIN INPUT" is cleared
    And "6{RUN_DIGITS}" is typed in "TIN INPUT"
    And the key "Tab" is pressed in "TIN INPUT"
    And "NEXT BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/enrollment-dates/{data:e2e-onboarding.groupId}"
    When the browser is on the "Hybrid Enrollment Dates Page"
    And "{DATE+0}" is entered in "START DATE INPUT"
    And the key "Tab" is pressed in "START DATE INPUT"
    And "{MID_OF_MONTH+1}" is entered in "END DATE INPUT"
    And the key "Tab" is pressed in "END DATE INPUT"
    And "START DATE LABEL" is clicked
    And "NEXT BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/employee-census/{data:e2e-onboarding.groupId}"
    When the browser is on the "Hybrid Member Census Page"
    And "MEMBERS LISTED" is visible
    And the Excel file "e2e-census-{RUN}.xlsx" is uploaded to "CENSUS FILE INPUT"
    And "UPLOAD STATUS" is visible within 60 seconds
    Then "Complete" is displayed in "UPLOAD STATUS"
    And "2" is displayed in "SUCCESSFUL MEMBERS"
    And "0" is displayed in "MEMBERS NEEDING ATTENTION"
    And the item of "MEMBER ROWS" with the text "Marsh, Leo" contains "All Members"
    And the item of "MEMBER ROWS" with the text "Calder, Ruth" contains "All Members"
    When "COMPLETE SETUP BUTTON" is clicked
    And "{DATE+0}" is stored as "e2e-onboarding.setupCompletedAt"
    And "CONFIRM COMPLETE BUTTON" is clicked
    Then "SETUP COMPLETE MESSAGE" is visible within 90 seconds
    And "true" is stored as "e2e-onboarding.setupCompleted"
    # The Portal Admin sees the group move on from Pending
    Given the browser is on the "LS Trust Login Page"
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-account/{data:e2e-onboarding.groupId}"
    And the browser is on the "Group Account Page"
    Then "enrolling" is displayed in "ACCOUNT STATUS"

  @groupAdmin @principalAgent
  Scenario: The Group Admin and the agent are told that the group set-up is complete
    Given "e2e-onboarding.setupCompleted" was stored earlier in this run
    Then an email with the subject "Your Group Setup Is Complete" is received by "{EMAIL:e2egadmin{RUN}}"
    And an email with the subject "Your Group Setup Is Complete" is received by "{data:e2e-onboarding.agentEmail}"

  @employee
  Scenario: Every member receives the enrollment invitation with the agent's branded link
    Given "e2e-onboarding.setupCompleted" was stored earlier in this run
    Then an email with the subject "L&S Trust - It's Time to Enroll!" is received by "{EMAIL:e2emember2-{RUN}}"
    # The enrollment link uses the agent's website suffix
    When the link with "/{data:e2e-onboarding.agentSuffix}/member-onboarding" in the email with the subject "L&S Trust - It's Time to Enroll!" to "{EMAIL:e2emember1-{RUN}}" is opened
    And the browser is on the "Member Sign Up Page"
    Then "GETTING STARTED TITLE" is visible
    And "EMAIL ADDRESS INPUT" is editable
    And "SEND CODE BUTTON" is enabled
    And "SIGN IN BUTTON" is enabled

  @principalAgent
  Scenario: The agent creates a Hybrid group and sees it in their groups
    Given "e2e-onboarding.agentOnboarded" was stored earlier in this run
    And "e2e-onboarding.agentGroupCreated" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:e2e-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/groups/add-account"
    And the browser is on the "Add Group Page"
    And "HYBRID CATEGORY" is checked
    And "Vance{RUN_LETTERS}, Adrian" is typed and chosen in "AGENT SELECT"
    And these values are entered:
      | element                     | value                   |
      | EFFECTIVE DATE INPUT        | {FIRST_OF_MONTH+2}      |
      | GROUP NAME INPUT            | Bull Street Bakery {RUN} |
      | ELIGIBLE MEMBER COUNT INPUT | 4                       |
      | ADDRESS1 INPUT              | 410 Abercorn St         |
    And the key "Tab" is pressed in "ADDRESS1 INPUT"
    And "Savannah" is entered in "CITY INPUT"
    And "Georgia" is typed and chosen in "STATE SELECT"
    And these values are entered:
      | element                      | value                    |
      | ZIP CODE INPUT               | 31401                    |
      | GROUP ADMIN FIRST NAME INPUT | Owen                     |
      | GROUP ADMIN LAST NAME INPUT  | Pryor                    |
      | GROUP ADMIN TITLE INPUT      | Owner                    |
      | GROUP ADMIN EMAIL INPUT      | {EMAIL:e2egadmin2-{RUN}} |
      | GROUP ADMIN PHONE INPUT      | 9125552395               |
    And the key "Tab" is pressed in "GROUP ADMIN PHONE INPUT"
    Then "Vance{RUN_LETTERS}, Adrian" is contained in the text of "AGENT SELECT"
    And "AGENCY INPUT" has the value "Vance Benefit Group"
    When "SEND TO GROUP BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/invite-success/"
    And "true" is stored as "e2e-onboarding.agentGroupCreated"
    And the browser is on the "Group Invite Success Page"
    And "SUCCESS TITLE" is visible
    And "Bull Street Bakery {RUN}" is contained in the text of "ADDED MESSAGE"
    And "Owen Pryor" is contained in the text of "EMAIL SENT MESSAGE"
    When the browser opens "/groups/manage-accounts"
    And the browser is on the "Group Lists Page"
    And "RESULTS COUNT" is visible
    And "FILTERS BUTTON" is clicked until "ACCOUNT NAME FILTER" is visible
    And "Bull Street Bakery {RUN}" is entered in "ACCOUNT NAME FILTER"
    And the key "Enter" is pressed in "ACCOUNT NAME FILTER"
    Then the number of "TABLE ROWS" is 1
    And the item of "TABLE ROWS" with the text "Bull Street Bakery {RUN}" contains "Pryor, Owen"
    And the item of "TABLE ROWS" with the text "Bull Street Bakery {RUN}" contains "Vance{RUN_LETTERS}, Adrian"
    And the item of "TABLE ROWS" with the text "Bull Street Bakery {RUN}" contains "pending"
    And an email with the subject "It's Time: Set Up Your Group Account Now" is received by "{EMAIL:e2egadmin2-{RUN}}"

  # ==================== 4. Consumer ====================

  @employee
  Scenario: The agent's website offers a quote and a member login
    Given "e2e-onboarding.agentOnboarded" was stored earlier in this run
    When the browser opens "/{data:e2e-onboarding.agentSuffix}"
    And the browser is on the "Agent Landing Page"
    Then "MEMBER LOGIN LINK" is visible
    And "HEADLINE" is visible
    And "FIRST GET QUOTE LINK" is visible
    And "MEMBER LOGIN LINK" has the attribute "href" set to "/{data:e2e-onboarding.agentSuffix}/login"

  @employee
  Scenario: The quote asks four questions and flags each one left unanswered
    Given "e2e-onboarding.agentOnboarded" was stored earlier in this run
    When the browser opens "/{data:e2e-onboarding.agentSuffix}/enroll"
    And the browser is on the "Enroll Quote Page"
    Then "HEADING" is visible
    And "ZIP INPUT" is editable
    And "DATE OF BIRTH INPUT" has the attribute "placeholder" set to "MM/DD/YYYY"
    And the items of "GENDER OPTIONS" are, in order:
      | text   |
      | Female |
      | Male   |
    And the following texts are displayed in "COVER GROUP":
      | text               |
      | Just me            |
      | Me and my spouse   |
      | Me and my children |
      | My whole family    |
    And "SHOW PLANS BUTTON" is enabled
    When "SHOW PLANS BUTTON" is clicked
    Then "ZIP ERROR" is visible
    And "DATE OF BIRTH ERROR" is visible
    And "GENDER ERROR" is visible
    And "COVER ERROR" is visible
    And the page URL does not contain "/enroll/coverage"

  # The date of birth is the 1st of this month 41 years ago, so the age is always 41
  @smoke @employee
  Scenario: The consumer gets a quote, chooses a plan, creates an account and enters their details
    Given "e2e-onboarding.agentOnboarded" was stored earlier in this run
    And "e2e-onboarding.consumerEmail" has not been stored yet in this run
    When the browser opens "/{data:e2e-onboarding.agentSuffix}/enroll"
    And the browser is on the "Enroll Quote Page"
    And "31401" is entered in "ZIP INPUT"
    And "{FIRST_OF_MONTH+0|MM/DD/}{YEAR-41}" is entered in "DATE OF BIRTH INPUT"
    And "MALE OPTION" is clicked
    And "JUST ME OPTION" is clicked
    And "SHOW PLANS BUTTON" is clicked
    Then the page URL contains "/{data:e2e-onboarding.agentSuffix}/enroll/coverage"
    And the browser is on the "Enroll Coverage Page"
    And "Just me" is displayed in "FOR VALUE"
    And "Male" is displayed in "GENDER VALUE"
    And "GA 31401" is displayed in "LIVING IN VALUE"
    And "41" is displayed in "AGE VALUE"
    And "BUNDLE HEADING" is visible
    And "ADD ON SECTION" is visible
    And "CONTINUE BUTTON" is visible
    When "CHOOSE BASE PLAN BUTTON" is clicked
    Then the item of "COST SUMMARY ITEMS" with the text "Base Plan" contains "$"
    And "Total each month" is contained in the text of "COST SUMMARY"
    When "CONTINUE BUTTON" is clicked
    Then the page URL contains "/enroll/account"
    And the browser is on the "Enroll Account Page"
    And "HEADING" is visible
    And "FIRST NAME INPUT" has the attribute "aria-required" set to "true"
    And "LAST NAME INPUT" has the attribute "aria-required" set to "true"
    And "EMAIL INPUT" has the attribute "aria-required" set to "true"
    And "MOBILE PHONE INPUT" has the attribute "aria-required" set to "true"
    And the number of "REQUIRED MIDDLE NAME INPUT" is 0
    When these values are entered:
      | element            | value                    |
      | FIRST NAME INPUT   | Owen                     |
      | LAST NAME INPUT    | Prescott                 |
      | EMAIL INPUT        | {EMAIL:e2econsumer{RUN}} |
      | MOBILE PHONE INPUT | 9125552477               |
    And "{EMAIL:e2econsumer{RUN}}" is stored as "e2e-onboarding.consumerEmail"
    And "EMAIL ME MY CODE BUTTON" is clicked
    Then the page URL contains "/enroll/email-code"
    And the browser is on the "Enroll Email Code Page"
    And "HEADING" is visible
    And the page shows the text "{EMAIL:e2econsumer{RUN}}"
    And "CODE INPUT" has the attribute "maxlength" set to "6"
    And "PASSWORD INPUT" has the attribute "type" set to "password"
    And "SEND NEW CODE BUTTON" is visible
    When the code emailed to "{EMAIL:e2econsumer{RUN}}" is entered in "CODE INPUT"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "PASSWORD INPUT"
    And "CONTINUE BUTTON" is clicked
    Then the page URL contains "/enroll/details"
    And "true" is stored as "e2e-onboarding.consumerAccountCreated"
    And the browser is on the "Enroll Details Page"
    And "Owen" is contained in the text of "HEADING"
    When "SEX MALE ANSWER" is clicked
    And "MARITAL SINGLE ANSWER" is clicked
    And "MEC NO ANSWER" is clicked
    And "CITIZEN YES ANSWER" is clicked
    And "5{RUN_DIGITS}" is entered in "SSN INPUT"
    And "410 Abercorn St" is entered in "STREET INPUT"
    And "Savannah" is entered in "CITY INPUT"
    And "31401" is entered in "ZIP INPUT"
    And "SAVE AND CONTINUE BUTTON" is clicked
    Then the browser is on the "Enroll Shell"
    And "REVIEW STEP" is visible within 60 seconds
    And "true" is stored as "e2e-onboarding.consumerDetailsSaved"

  @portalAdmin
  Scenario: The Portal Admin sees the consumer in Individual Enrollments under the agent of this run
    Given "e2e-onboarding.consumerAccountCreated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/individual/manage-individual-accounts"
    And the browser is on the "Individual Enrollments Page"
    And "RESULTS COUNT" is visible
    And "FILTERS BUTTON" is clicked until "SEARCH INPUT" is visible
    And "{data:e2e-onboarding.consumerEmail}" is entered in "SEARCH INPUT"
    And the key "Enter" is pressed in "SEARCH INPUT"
    Then the number of "TABLE ROWS" is 1
    And the item of "TABLE ROWS" with the text "{data:e2e-onboarding.consumerEmail}" contains "Owen Prescott"
    And the item of "TABLE ROWS" with the text "{data:e2e-onboarding.consumerEmail}" contains "Link: /{data:e2e-onboarding.agentSuffix}"
    And the item of "TABLE ROWS" with the text "{data:e2e-onboarding.consumerEmail}" contains "In Progress"

  @smoke @employee @portalAdmin
  Scenario: The consumer reviews, signs and pays, and the enrollment becomes Enrolled
    Given "e2e-onboarding.consumerDetailsSaved" was stored earlier in this run
    And "e2e-onboarding.consumerPaidAt" has not been stored yet in this run
    And the browser is on the "Member Login Page"
    And "{data:e2e-onboarding.consumerEmail}" signs in at "/{data:e2e-onboarding.agentSuffix}/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/{data:e2e-onboarding.agentSuffix}/enroll/review"
    And the browser is on the "Enroll Review Page"
    Then "HEADING" is visible
    And "Base Plan" is contained in the text of "PLANS"
    And "Owen Prescott" is contained in the text of "COVERED PEOPLE"
    And each element displays its text:
      | element             | text                                 |
      | NAME DETAIL         | Owen Prescott                        |
      | DATE OF BIRTH DETAIL | {FIRST_OF_MONTH+0\|MM/DD/}{YEAR-41} |
      | EMAIL DETAIL        | {data:e2e-onboarding.consumerEmail}  |
      | SSN DETAIL          | XXX-XX-{RUN_DIGITS:4}                |
    And "Coverage starts" is contained in the text of "COVERAGE START"
    And the number of "CHANGE BUTTONS" is 3
    When "CONTINUE BUTTON" is clicked
    Then the page URL contains "/enroll/sign"
    And the browser is on the "Enroll Sign Page"
    And "HEADING" is visible
    And the number of "AGREEMENT BUTTONS" is 3
    And item 1 of "AGREEMENT BUTTONS" contains "Read and accept"
    And "Owen Prescott" is contained in the text of "SIGNATURE HINT"
    And "SIGNATURE INPUT" is editable
    When "FIRST AGREEMENT BUTTON" is clicked
    And "ACCEPT BUTTON" is clicked
    And "DIALOG" is not visible
    And "FIRST AGREEMENT BUTTON" is clicked
    And "ACCEPT BUTTON" is clicked
    And "DIALOG" is not visible
    And "FIRST AGREEMENT BUTTON" is clicked
    And "ACCEPT BUTTON" is clicked
    And "DIALOG" is not visible
    Then the number of "AGREEMENT BUTTONS" is 0
    When "Owen Prescott" is entered in "SIGNATURE INPUT"
    Then "SIGN BUTTON" is enabled
    When "SIGN BUTTON" is clicked
    Then the page URL contains "/enroll/pay"
    And the browser is on the "Enroll Pay Page"
    And "HEADING" is visible
    And "$" is contained in the text of "DUE TODAY"
    And "PAY BUTTON" is disabled
    When the text of "DUE TODAY" is stored as "e2e-onboarding.dueToday"
    Then "Pay {data:e2e-onboarding.dueToday} to L&S Trust" is displayed in "PAY BUTTON"
    When "4242424242424242" is entered in "CARD NUMBER INPUT"
    And "12/35" is entered in "CARD EXPIRY INPUT"
    And "123" is entered in "CARD CVC INPUT"
    And "SAVE CARD BUTTON" is clicked
    Then "PAY BUTTON" is enabled within 60 seconds
    When "{DATE+0}" is stored as "e2e-onboarding.consumerPaidAt"
    And "PAY BUTTON" is clicked
    Then "SUCCESS DIALOG" is visible within 90 seconds
    And "was charged to Visa ending 4242" is contained in the text of "SUCCESS DIALOG"
    When "FINISH BUTTON" is clicked
    Then the page URL contains "/enroll/enrolled"
    And the browser is on the "Enroll Confirmation Page"
    And "You are enrolled, Owen." is displayed in "HEADING"
    And "{data:e2e-onboarding.consumerEmail}" is contained in the text of "SUMMARY"
    When the part of the text of "SUMMARY" matching "[A-Z][a-z]+ \d{1,2}, \d{4}" is stored as "e2e-onboarding.coverageStart"
    Then "Signed by Owen Prescott" is contained in the text of "APPLICATION SIGNED ITEM"
    And "Done" is contained in the text of "APPLICATION SIGNED ITEM"
    And "paid by Visa ending 4242" is contained in the text of "PAYMENT ITEM"
    And "Paid" is contained in the text of "PAYMENT ITEM"
    And "{data:e2e-onboarding.coverageStart}" is contained in the text of "COVERAGE BEGINS ITEM"
    And "true" is stored as "e2e-onboarding.consumerEnrolled"
    # The ID card shows the consumer, a member ID and the coverage start date
    And "Owen Prescott" is contained in the text of "ID CARD"
    And "{data:e2e-onboarding.coverageStart}" is contained in the text of "ID CARD"
    And the part of the text of "ID CARD" matching "LS-\d+-\d+" is stored as "e2e-onboarding.memberId"
    When the browser is on the "Enroll Shell"
    And "SIGN OUT BUTTON" is clicked
    # The Portal Admin sees the enrollment as Enrolled
    Given the browser is on the "LS Trust Login Page"
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/individual/manage-individual-accounts"
    And the browser is on the "Individual Enrollments Page"
    And "RESULTS COUNT" is visible
    And "FILTERS BUTTON" is clicked until "SEARCH INPUT" is visible
    And "{data:e2e-onboarding.consumerEmail}" is entered in "SEARCH INPUT"
    And the key "Enter" is pressed in "SEARCH INPUT"
    Then the item of "TABLE ROWS" with the text "{data:e2e-onboarding.consumerEmail}" contains "Enrolled"
