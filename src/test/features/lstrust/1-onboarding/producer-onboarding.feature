@regression @producerOnboarding
Feature: Producer Onboarding
  Portal Admin adds a principal agent and sends the invite.
  Agent activates the account and completes the five onboarding steps.

  # ---------- Get Appointed (public request to onboard) ----------

  # Pending: no Get Appointed page on DEV (checked the portal, lstrust.com and dev.lstrust.com)

  @portalAdmin
  Scenario: Requests to Onboard lists the requests with their actions
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "RESULTS COUNT" is visible
    And "LIST SELECTOR" is clicked
    And the item "Requests to Onboard" is clicked in the list "LIST OPTIONS"
    Then "RESULTS COUNT" is visible
    And the following texts are displayed in "TABLE HEADER":
      | text                 |
      | Agent Name           |
      | Agency Name          |
      | Principal?           |
      | Principal Agent Name |
      | Resident State       |
      | Request Date         |
      | Action               |
    And "FIRST ROW" is visible
    When "FIRST ROW ACTION BUTTON" is clicked
    Then the items of "MENU ITEMS" are, in order:
      | text                      |
      | Send Onboarding Invite    |
      | Decline Onboarding Invite |
      | Delete                    |

  # ---------- Add Agent ----------

  @smoke @portalAdmin
  Scenario: Add Agent page shows the onboarding steps, every field and the actions
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "ADD AGENT BUTTON" is clicked until the page URL contains "/agentflow"
    And the browser is on the "Agent Information Page"
    Then "NPN INPUT" is visible
    And each element contains its text:
      | element                | text               |
      | AGENT INFORMATION TAB  | STEP 1             |
      | AGENT INFORMATION TAB  | Agent Information  |
      | LICENSE AND EO TAB     | STEP 2             |
      | LICENSE AND EO TAB     | License and E&O    |
      | AGENCY INFORMATION TAB | STEP 3             |
      | AGENCY INFORMATION TAB | Agency Information |
      | BACKGROUND TAB         | STEP 4             |
      | BACKGROUND TAB         | Background         |
      | TERMS TAB              | STEP 5             |
      | TERMS TAB              | Terms & Conditions |
    # Each input is found by its label, so the labels are checked too
    And "FIRST NAME INPUT" is visible
    And "MIDDLE NAME INPUT" is visible
    And "LAST NAME INPUT" is visible
    And "DATE OF BIRTH INPUT" is visible
    And "EMAIL INPUT" is visible
    And "MOBILE PHONE INPUT" is visible
    And "ALTERNATE PHONE INPUT" is visible
    And "WEBSITE SUFFIX INPUT" is visible
    And "ADDRESS1 INPUT" is visible
    And "CITY INPUT" is visible
    And "STATE SELECT" is visible
    And "ZIP CODE INPUT" is visible
    And "NPN REQUIRED MARKER" is visible
    And "FIRST NAME REQUIRED MARKER" is visible
    And "LAST NAME REQUIRED MARKER" is visible
    And "DATE OF BIRTH REQUIRED MARKER" is visible
    And "EMAIL REQUIRED MARKER" is visible
    And "WEBSITE SUFFIX REQUIRED MARKER" is visible
    And "ADDRESS REQUIRED MARKER" is visible
    And "CITY REQUIRED MARKER" is visible
    And "STATE REQUIRED MARKER" is visible
    And "ZIP CODE REQUIRED MARKER" is visible
    And "MIDDLE NAME REQUIRED MARKER" is not visible
    And "MOBILE PHONE REQUIRED MARKER" is not visible
    And "ALTERNATE PHONE REQUIRED MARKER" is not visible
    And "PRINCIPAL AGENT YES" is visible
    And "PRINCIPAL AGENT NO" is visible
    And "LINE OF BUSINESS GROUP" is visible
    And "LINE OF BUSINESS INDIVIDUAL" is visible
    And "supported formats: .png, .jpg, .jpeg" is contained in the text of "AGENT LOGO UPLOAD"
    And each element displays its text:
      | element                  | text               |
      | BRANDING SECTION         | Branding & Website |
      | BUSINESS ADDRESS SECTION | Business Address   |
      | MAILING ADDRESS SECTION  | Mailing Address    |
    And "SAVE AND SEND BUTTON" is enabled
    And "NEXT BUTTON" is enabled

  @portalAdmin
  Scenario: Mandatory fields are flagged when an empty agent is saved
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "ADD AGENT BUTTON" is clicked until the page URL contains "/agentflow"
    And the browser is on the "Agent Information Page"
    And "SAVE AND SEND BUTTON" is clicked
    Then each element displays its text:
      | element              | text     |
      | NPN ERROR            | Required |
      | FIRST NAME ERROR     | Required |
      | LAST NAME ERROR      | Required |
      | DATE OF BIRTH ERROR  | Required |
      | EMAIL ERROR          | Required |
      | WEBSITE SUFFIX ERROR | Required |
      | CITY ERROR           | Required |
      | ZIP CODE ERROR       | Required |
      | MAIL CITY ERROR      | Required |
      | MAIL ZIP CODE ERROR  | Required |
    And "SAVE AND SEND BUTTON" is visible
    And the page URL does not contain "invite-onboard-success"

  @portalAdmin
  Scenario Outline: Add Agent rejects "<value>" in <field>
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "ADD AGENT BUTTON" is clicked until the page URL contains "/agentflow"
    And the browser is on the "Agent Information Page"
    And "<value>" is entered in "<field>"
    And the key "Tab" is pressed in "<field>"
    And "SAVE AND SEND BUTTON" is clicked
    Then "<message>" is displayed in "<error>"
    And "SAVE AND SEND BUTTON" is visible
    And the page URL does not contain "invite-onboard-success"

    Examples:
      | field                | value         | error                | message                                                                                                                |
      | NPN INPUT            | 92623A        | NPN ERROR            | Invalid National Producer Number                                                                                       |
      | NPN INPUT            | 123           | NPN ERROR            | Invalid National Producer Number                                                                                       |
      | EMAIL INPUT          | clara.mendes@ | EMAIL ERROR          | Invalid email                                                                                                          |
      | MOBILE PHONE INPUT   | 12345         | MOBILE PHONE ERROR   | Invalid phone number                                                                                                   |
      | WEBSITE SUFFIX INPUT | Clara Mendes! | WEBSITE SUFFIX ERROR | Input must contain only lowercase letters and hyphens (-). Hyphens cannot appear at the beginning or end of the input. |
      | WEBSITE SUFFIX INPUT | -clara-mendes | WEBSITE SUFFIX ERROR | Input must contain only lowercase letters and hyphens (-). Hyphens cannot appear at the beginning or end of the input. |
      | DATE OF BIRTH INPUT  | {DATE-3650}   | DATE OF BIRTH ERROR  | Agent must be 18 years of age or older                                                                                 |
      | ZIP CODE INPUT       | 123           | ZIP CODE ERROR       | Invalid Zipcode                                                                                                        |

  @portalAdmin
  Scenario: The brand colour is chosen from a fixed list of hues
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "ADD AGENT BUTTON" is clicked until the page URL contains "/agentflow"
    And the browser is on the "Agent Information Page"
    And "BRAND COLOR BUTTON" is clicked
    # Every 15 degrees from 0 to 345
    Then the number of "HUE OPTIONS" is 24
    And "FIRST HUE OPTION" is visible
    And "LAST HUE OPTION" is visible
    When "BLUE HUE OPTION" is clicked
    And "BRAND COLOR BUTTON" is clicked
    Then "BLUE HUE OPTION" has the attribute "aria-selected" set to "true"

  @portalAdmin
  Scenario: An agent email that already belongs to a portal user is rejected
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "ADD AGENT BUTTON" is clicked until the page URL contains "/agentflow"
    And the browser is on the "Agent Information Page"
    And "{ENV:PORTAL_ADMIN_EMAIL}" is entered in "EMAIL INPUT"
    And the key "Tab" is pressed in "EMAIL INPUT"
    Then "A User with this email address already exists" is displayed in "EMAIL ERROR"

  @smoke @portalAdmin
  Scenario: Portal Admin adds a principal agent and sends the invitation to onboard
    Given "producer-onboarding.agentEmail" has not been stored yet in this run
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
      | NPN INPUT            | 92{RUN_DIGITS}             |
      | FIRST NAME INPUT     | Clara                      |
      | LAST NAME INPUT      | Mendes                     |
      | DATE OF BIRTH INPUT  | 04/18/1986                 |
      | EMAIL INPUT          | {EMAIL:agent{RUN}}         |
      | MOBILE PHONE INPUT   | 9125552450                 |
      | WEBSITE SUFFIX INPUT | clara-mendes-{RUN_LETTERS} |
      | ADDRESS1 INPUT       | 22 Drayton St              |
      | CITY INPUT           | Savannah                   |
    And "src/test/resources/test-files/agency-logo.png" is uploaded to "AGENT LOGO FILE INPUT"
    And "Georgia" is typed and chosen in "STATE SELECT"
    And "31401" is entered in "ZIP CODE INPUT"
    And "SAME AS BUSINESS ADDRESS" is checked
    And "LINE OF BUSINESS GROUP" is checked
    Then "Upload complete" is contained in the text of "AGENT LOGO UPLOAD"
    And "PRINCIPAL AGENT YES" is marked as selected
    And "NPN INPUT" has the value "92{RUN_DIGITS}"
    And "FIRST NAME INPUT" has the value "Clara"
    And "LAST NAME INPUT" has the value "Mendes"
    And "DATE OF BIRTH INPUT" has the value "04/18/1986"
    And "EMAIL INPUT" has the value "{EMAIL:agent{RUN}}"
    And "(912) 555-2450" is contained in the value of "MOBILE PHONE INPUT"
    And "WEBSITE SUFFIX INPUT" has the value "clara-mendes-{RUN_LETTERS}"
    And "Georgia" is contained in the text of "STATE SELECT"
    And "SAME AS BUSINESS ADDRESS" is marked as selected
    And "MAIL CITY INPUT" has the value "Savannah"
    And "LINE OF BUSINESS GROUP" is marked as selected
    And the number of "FIELD ERRORS" is 0
    When "SAVE AND SEND BUTTON" is clicked
    Then the page URL contains "/agentflow/invite-onboard-success"
    And "{EMAIL:agent{RUN}}" is stored as "producer-onboarding.agentEmail"
    And "clara-mendes-{RUN_LETTERS}" is stored as "producer-onboarding.agentSuffix"
    And the browser is on the "Agent Invite Success Page"
    And "SUCCESS TITLE" is visible
    And "MESSAGE" is visible
    And "PROCEED TO HOME BUTTON" is visible
    # Listed in All Agents
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "RESULTS COUNT" is visible
    And "FILTERS BUTTON" is clicked until "AGENT NAME FILTER" is visible
    And "Mendes" is entered in "AGENT NAME FILTER"
    And "92{RUN_DIGITS}" is entered in "AGENT NPN FILTER"
    And the key "Enter" is pressed in "AGENT NPN FILTER"
    Then "NPN FILTER CHIP" is visible
    And the number of "AGENT ROWS" is 1
    And the item of "AGENT ROWS" with the text "92{RUN_DIGITS}" contains "Mendes, Clara"
    And the item of "AGENT ROWS" with the text "92{RUN_DIGITS}" contains "invited"
    And the item of "AGENT ROWS" with the text "92{RUN_DIGITS}" contains "Yes"
    And the attribute "href" of "FIRST AGENT LINK" is stored as "producer-onboarding.agentRecord"
    And an email with the subject "It's Time To Onboard: Start Now" is received by "{EMAIL:agent{RUN}}"

  @portalAdmin
  Scenario: A website suffix already used by another agent is rejected
    Given "producer-onboarding.agentSuffix" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "ADD AGENT BUTTON" is clicked until the page URL contains "/agentflow"
    And the browser is on the "Agent Information Page"
    And "PRINCIPAL AGENT YES" is checked
    And these values are entered:
      | element              | value                                |
      | NPN INPUT            | 93{RUN_DIGITS}                       |
      | FIRST NAME INPUT     | Nora                                 |
      | LAST NAME INPUT      | Quinn                                |
      | DATE OF BIRTH INPUT  | 04/18/1986                           |
      | EMAIL INPUT          | {EMAIL:agentdup{RUN}}                |
      | MOBILE PHONE INPUT   | 9125552450                           |
      | WEBSITE SUFFIX INPUT | {data:producer-onboarding.agentSuffix} |
      | ADDRESS1 INPUT       | 22 Drayton St                        |
      | CITY INPUT           | Savannah                             |
    And "src/test/resources/test-files/agency-logo.png" is uploaded to "AGENT LOGO FILE INPUT"
    And "Georgia" is typed and chosen in "STATE SELECT"
    And "31401" is entered in "ZIP CODE INPUT"
    And "SAME AS BUSINESS ADDRESS" is checked
    And "LINE OF BUSINESS GROUP" is checked
    And "SAVE AND SEND BUTTON" is clicked
    Then the page shows the text "Agent with this personalized website suffix already exists. Please choose another one."
    And "SAVE AND SEND BUTTON" is visible
    And the page URL does not contain "invite-onboard-success"

  # Known bug: duplicate NPN is accepted for a second agent
  # @portalAdmin @fail
  # Scenario: An NPN that already belongs to another agent is rejected
  #   Given "producer-onboarding.agentEmail" was stored earlier in this run
  #   And the browser is on the "LS Trust Login Page"
  #   And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
  #   When the browser opens "/admin/producers"
  #   And the browser is on the "Producers Page"
  #   And "ADD AGENT BUTTON" is clicked until the page URL contains "/agentflow"
  #   And the browser is on the "Agent Information Page"
  #   And "PRINCIPAL AGENT YES" is checked
  #   And these values are entered:
  #     | element              | value                         |
  #     | NPN INPUT            | 92{RUN_DIGITS}                |
  #     | FIRST NAME INPUT     | Nora                          |
  #     | LAST NAME INPUT      | Quinn                         |
  #     | DATE OF BIRTH INPUT  | 04/18/1986                    |
  #     | EMAIL INPUT          | {EMAIL:agentnpn{RUN}}         |
  #     | WEBSITE SUFFIX INPUT | clara-mendes-{RUN_LETTERS}-npn |
  #     | ADDRESS1 INPUT       | 22 Drayton St                 |
  #     | CITY INPUT           | Savannah                      |
  #   And "Georgia" is typed and chosen in "STATE SELECT"
  #   And "31401" is entered in "ZIP CODE INPUT"
  #   And "SAVE AND SEND BUTTON" is clicked
  #   Then "SAVE AND SEND BUTTON" is visible
  #   And the page URL does not contain "invite-onboard-success"

  # Agent website and branded login are covered in e2e-onboarding

  # ---------- Agent activation ----------

  @principalAgent
  Scenario: A wrong verification code is rejected with a clear message
    Given "producer-onboarding.agentEmail" was stored earlier in this run
    And "producer-onboarding.agentActivated" has not been stored yet in this run
    When the link with "/onboarding-invitation?" in the email with the subject "It's Time To Onboard: Start Now" to "{data:producer-onboarding.agentEmail}" is opened
    And the browser is on the "Account Activation Page"
    And "SEND CODE BUTTON" is clicked
    Then the page URL contains "/verification-code"
    And "CODE HEADING" is visible
    And "CODE SENT TEXT" is visible
    And the number of "CODE BOXES" is 6
    And "VERIFY CODE BUTTON" is enabled
    And "RESEND CODE LINK" is visible
    And "CODE EXPIRY TEXT" is visible
    When the code "123456" is entered in "CODE BOXES"
    And "VERIFY CODE BUTTON" is clicked
    Then "WRONG CODE MESSAGE" is visible
    And the number of "CODE TECHNICAL ERROR" is 0
    And the page URL contains "/verification-code"
    And "PASSWORD HEADING" is not visible

  # Known bug: code 000000 shows the raw backend error (GraphQL error, OTC missing, traceId)
  # @principalAgent @fail
  # Scenario: The code 000000 is rejected with a clear message
  #   Same steps as the wrong code scenario above, with the code "000000"

  @smoke @principalAgent
  Scenario: Agent activates the account from the invitation and lands on Agent Information
    Given "producer-onboarding.agentEmail" was stored earlier in this run
    And "producer-onboarding.agentActivated" has not been stored yet in this run
    # The invitation link uses the agent's own website suffix
    When the link with "/{data:producer-onboarding.agentSuffix}/onboarding-invitation?" in the email with the subject "It's Time To Onboard: Start Now" to "{data:producer-onboarding.agentEmail}" is opened
    And the browser is on the "Account Activation Page"
    And "SEND CODE BUTTON" is clicked
    And the page URL contains "/verification-code"
    And the code emailed to "{data:producer-onboarding.agentEmail}" is entered in "CODE BOXES"
    And "VERIFY CODE BUTTON" is clicked
    Then the page URL contains "/change-password"
    And "PASSWORD HEADING" is visible
    When the environment variable "LSTRUST_QA_PASSWORD" is entered in "NEW PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "CONFIRM PASSWORD INPUT"
    And "PASSWORD SUBMIT BUTTON" is enabled
    And "PASSWORD SUBMIT BUTTON" is clicked
    Then the page URL contains "/agentflow/"
    And "true" is stored as "producer-onboarding.agentActivated"
    And the last part of the page URL is stored as "producer-onboarding.agentUid"
    And the browser is on the "Welcome Modal"
    And "MODAL" is visible
    And "Welcome to the LS Trust Portal!" is displayed in "TITLE"
    And "Proof of E&O coverage, a completed W-9, and banking info" is contained in the text of "MODAL"
    When "CLOSE BUTTON" is clicked
    Then "MODAL" is not visible
    And the browser is on the "Portal Shell"
    And "Principal Agent" is displayed in "USER ROLE"
    And the browser is on the "Agent Information Page"
    And "NPN INPUT" has the value "92{RUN_DIGITS}"
    And "FIRST NAME INPUT" has the value "Clara"
    And "LAST NAME INPUT" has the value "Mendes"
    And "EMAIL INPUT" has the value "{data:producer-onboarding.agentEmail}"
    And "WEBSITE SUFFIX INPUT" has the value "{data:producer-onboarding.agentSuffix}"
    And "NEXT BUTTON" is enabled

  @principalAgent @portalAdmin
  Scenario: The agent can correct Agent Information before moving on
    Given "producer-onboarding.agentUid" was stored earlier in this run
    And "producer-onboarding.agentOnboarded" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/agentflow/{data:producer-onboarding.agentUid}"
    And the browser is on the "Agent Information Page"
    And "9125552451" is typed in "ALTERNATE PHONE INPUT"
    And "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/license/{data:producer-onboarding.agentUid}"
    # The Portal Admin sees the new phone on the agent record
    Given the browser is on the "LS Trust Login Page"
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "{data:producer-onboarding.agentRecord}"
    And the browser is on the "Agent Record Page"
    Then "(912) 555-2451" is displayed in "ALTERNATE PHONE"

  # ---------- Step 2: License and E&O ----------

  @principalAgent
  Scenario: License and E&O requires a resident licence and the E&O details
    Given "producer-onboarding.agentUid" was stored earlier in this run
    And "producer-onboarding.agentOnboarded" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/agentflow/license/{data:producer-onboarding.agentUid}"
    And the browser is on the "Agent License and E&O Page"
    Then "License Information" is displayed in "LICENSE SECTION HEADING"
    And "LICENSE HINT" is visible
    And "ADD LICENSES BUTTON" is enabled
    And the following texts are displayed in "LICENSE TABLE HEADER":
      | text             |
      | License Entity   |
      | License Category |
      | License State    |
      | License Type     |
      | License Number   |
      | Effective Date   |
      | Expiration Date  |
    And "E&O Information" is displayed in "EO SECTION"
    And "EO CARRIER NAME INPUT" is editable
    And "EO POLICY NUMBER INPUT" is editable
    And "POLICYHOLDER INPUT" is editable
    And "EO EFFECTIVE DATE INPUT" is editable
    And "EO EXPIRATION DATE INPUT" is editable
    And "COVERAGE QUESTION" is visible
    And "Upload Evidence of Coverage" is contained in the text of "EO DOCUMENTS UPLOAD"
    When "NEXT BUTTON" is clicked
    Then "At least one Individual resident license needed." is displayed in "ERROR MESSAGE"
    And each element displays its text:
      | element                  | text     |
      | EO CARRIER NAME ERROR    | Required |
      | EO POLICY NUMBER ERROR   | Required |
      | POLICYHOLDER ERROR       | Required |
      | EO EFFECTIVE DATE ERROR  | Required |
      | EO EXPIRATION DATE ERROR | Required |
    And the page URL contains "/agentflow/license/"
    When "ADD LICENSES BUTTON" is clicked
    Then "LICENSE DIALOG TITLE" is visible
    And "RESIDENT RADIO" is visible
    And "NON RESIDENT RADIO" is visible
    And "LICENSE ENTITY SELECT" is visible
    And "LICENSE STATE SELECT" is visible
    And "A&H" is contained in the text of "LICENSE TYPE SELECT"
    And "LICENSE NUMBER INPUT" is editable
    And "LICENSE EFFECTIVE DATE INPUT" is editable
    And "LICENSE EXPIRATION DATE INPUT" is editable
    # Save stays disabled until the licence is complete
    And "DIALOG SAVE BUTTON" is disabled
    When "RESIDENT RADIO" is checked
    And "Individual" is typed and chosen in "LICENSE ENTITY SELECT"
    And "LICENSE DIALOG TITLE" is clicked
    Then "DIALOG SAVE BUTTON" is disabled
    When "DIALOG CANCEL BUTTON" is clicked
    Then "LEAVE WARNING" is visible
    When "LEAVE WARNING YES BUTTON" is clicked
    Then "LICENSE DIALOG" is not visible
    And the number of "LICENSE ROWS" is 0

  @principalAgent
  Scenario: Wrong licence dates and unsupported E&O files are refused
    Given "producer-onboarding.agentUid" was stored earlier in this run
    And "producer-onboarding.agentOnboarded" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/agentflow/license/{data:producer-onboarding.agentUid}"
    And the browser is on the "Agent License and E&O Page"
    And "ADD LICENSES BUTTON" is clicked
    And "RESIDENT RADIO" is checked
    And "Individual" is typed and chosen in "LICENSE ENTITY SELECT"
    And "Georgia" is typed and chosen in "LICENSE STATE SELECT"
    And "GA{RUN_DIGITS}" is entered in "LICENSE NUMBER INPUT"
    # A licence that expired last year
    And "01-01-{YEAR-2}" is entered in "LICENSE EFFECTIVE DATE INPUT"
    And the key "Tab" is pressed in "LICENSE EFFECTIVE DATE INPUT"
    And "01-01-{YEAR-1}" is entered in "LICENSE EXPIRATION DATE INPUT"
    And the key "Tab" is pressed in "LICENSE EXPIRATION DATE INPUT"
    And "LICENSE DIALOG TITLE" is clicked
    Then "Date must be equal to or greater than today's date" is contained in the text of "LICENSE DIALOG"
    And "DIALOG SAVE BUTTON" is disabled
    # A licence that expires before its effective date
    When "06-01-{YEAR+1}" is entered in "LICENSE EFFECTIVE DATE INPUT"
    And the key "Tab" is pressed in "LICENSE EFFECTIVE DATE INPUT"
    And "03-01-{YEAR+1}" is entered in "LICENSE EXPIRATION DATE INPUT"
    And the key "Tab" is pressed in "LICENSE EXPIRATION DATE INPUT"
    And "LICENSE DIALOG TITLE" is clicked
    Then "Expiration date must be greater than effective date" is contained in the text of "LICENSE DIALOG"
    And "DIALOG SAVE BUTTON" is disabled
    When "DIALOG CANCEL BUTTON" is clicked
    And "LEAVE WARNING YES BUTTON" is clicked
    Then "LICENSE DIALOG" is not visible
    When "src/test/resources/test-files/census-notes.txt" is uploaded to "EO DOCUMENTS FILE INPUT"
    Then "File is of invalid type" is contained in the text of "EO DOCUMENTS UPLOAD"
    And the page shows the text "Supported file types: .jpg, .jpeg, .png, .pdf"

  @smoke @principalAgent
  Scenario: Agent adds a resident licence and the E&O coverage
    Given "producer-onboarding.agentUid" was stored earlier in this run
    And "producer-onboarding.agentOnboarded" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/agentflow/license/{data:producer-onboarding.agentUid}"
    And the browser is on the "Agent License and E&O Page"
    And "ADD LICENSES BUTTON" is clicked
    And "RESIDENT RADIO" is checked
    And "Individual" is typed and chosen in "LICENSE ENTITY SELECT"
    And "Georgia" is typed and chosen in "LICENSE STATE SELECT"
    And "GA{RUN_DIGITS}" is entered in "LICENSE NUMBER INPUT"
    And "01-01-{YEAR}" is entered in "LICENSE EFFECTIVE DATE INPUT"
    And the key "Tab" is pressed in "LICENSE EFFECTIVE DATE INPUT"
    And "12-31-{YEAR+1}" is entered in "LICENSE EXPIRATION DATE INPUT"
    And the key "Tab" is pressed in "LICENSE EXPIRATION DATE INPUT"
    And "LICENSE NUMBER LABEL" is clicked
    And "DIALOG SAVE BUTTON" is enabled
    And "DIALOG SAVE BUTTON" is clicked
    Then "LICENSE DIALOG" is not visible
    And the number of "LICENSE ROWS" is 1
    And the following texts are displayed in "LICENSE ROWS":
      | text           |
      | Individual     |
      | Resident       |
      | Georgia        |
      | A&H            |
      | GA{RUN_DIGITS} |
      | 01/01/{YEAR}   |
      | 12/31/{YEAR+1} |
    When "Harbor Mutual" is entered in "EO CARRIER NAME INPUT"
    And "EO{RUN_DIGITS}" is entered in "EO POLICY NUMBER INPUT"
    And "COVERAGE YES" is checked
    And "Clara Mendes" is entered in "POLICYHOLDER INPUT"
    And "01-01-{YEAR}" is entered in "EO EFFECTIVE DATE INPUT"
    And the key "Tab" is pressed in "EO EFFECTIVE DATE INPUT"
    And "12-31-{YEAR+1}" is entered in "EO EXPIRATION DATE INPUT"
    And the key "Tab" is pressed in "EO EXPIRATION DATE INPUT"
    And "EO CARRIER NAME LABEL" is clicked
    And "src/test/resources/test-files/evidence-of-coverage.pdf" is uploaded to "EO DOCUMENTS FILE INPUT"
    Then "Upload complete" is contained in the text of "EO DOCUMENTS UPLOAD"
    And "COVERAGE YES" is marked as selected
    When "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/agency-information/{data:producer-onboarding.agentUid}"

  # Known bug: agent status stays "invited" after License and E&O is saved
  # @portalAdmin @fail
  # Scenario: The agent status is Incomplete once License and E&O is saved
  #   Search All Agents as in "Portal Admin adds a principal agent", then:
  #   Then the item of "AGENT ROWS" with the text "92{RUN_DIGITS}" contains "incomplete"

  # ---------- Step 3: Agency Information ----------

  @principalAgent
  Scenario: Agency Information requires the agency and admin details
    Given "producer-onboarding.agentUid" was stored earlier in this run
    And "producer-onboarding.agentOnboarded" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/agentflow/agency-information/{data:producer-onboarding.agentUid}"
    And the browser is on the "Agent Agency Information Page"
    Then "AGENCY NAME INPUT" is editable
    And each element displays its text:
      | element                  | text                         |
      | AGENCY ADMIN SECTION     | Agency Admin Information     |
      | BUSINESS ADDRESS SECTION | Business Address Information |
      | BANKING SECTION          | Banking Information          |
      | W9 SECTION               | W9 Information               |
    And "SAME AS PRINCIPAL AGENT" is visible
    And "AGENCY LOGO UPLOAD" is visible
    When "NEXT BUTTON" is clicked
    Then each element displays its text:
      | element                | text     |
      | AGENCY NAME ERROR      | Required |
      | ADMIN FIRST NAME ERROR | Required |
      | ADMIN LAST NAME ERROR  | Required |
      | ADMIN EMAIL ERROR      | Required |
    And the page URL contains "/agentflow/agency-information/"
    When "SAME AS PRINCIPAL AGENT" is checked
    Then "ADMIN FIRST NAME INPUT" has the value "Clara"
    And "ADMIN LAST NAME INPUT" has the value "Mendes"
    And "ADMIN EMAIL INPUT" has the value "{data:producer-onboarding.agentEmail}"
    And "ADMIN FIRST NAME ERROR" is not visible

  @principalAgent
  Scenario: The agency logo takes only the file types the page lists
    Given "producer-onboarding.agentUid" was stored earlier in this run
    And "producer-onboarding.agentOnboarded" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/agentflow/agency-information/{data:producer-onboarding.agentUid}"
    And the browser is on the "Agent Agency Information Page"
    Then "Supported file types: .jpg, .jpeg, .png" is contained in the text of "AGENCY LOGO AREA"
    When "src/test/resources/test-files/w9-form.pdf" is uploaded to "AGENCY LOGO FILE INPUT"
    Then "File is of invalid type" is contained in the text of "AGENCY LOGO UPLOAD"

  @smoke @principalAgent
  Scenario: Agent completes Agency Information with banking details and a W9
    Given "producer-onboarding.agentUid" was stored earlier in this run
    And "producer-onboarding.agentOnboarded" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/agentflow/agency-information/{data:producer-onboarding.agentUid}"
    And the browser is on the "Agent Agency Information Page"
    And "Mendes Benefit Partners" is entered in "AGENCY NAME INPUT"
    And "STANDARD CATEGORY" is clicked
    And "src/test/resources/test-files/agency-logo.png" is uploaded to "AGENCY LOGO FILE INPUT"
    And "SAME AS PRINCIPAL AGENT" is checked
    And these values are entered:
      | element                     | value        |
      | ACCOUNT HOLDER INPUT        | Clara Mendes |
      | ROUTING NUMBER INPUT        | 110000000    |
      | ACCOUNT NUMBER INPUT        | 000123456789 |
      | CONFIRM ACCOUNT NUMBER INPUT | 000123456789 |
    And "CHECKING ACCOUNT" is clicked
    And "W9 MANUAL" is clicked
    And "src/test/resources/test-files/w9-form.pdf" is uploaded to "W9 FILE INPUT"
    Then "Upload complete" is contained in the text of "W9 UPLOAD"
    And "Upload complete" is contained in the text of "AGENCY LOGO UPLOAD"
    # The account number is masked once entered
    And "000123456789" is not contained in the value of "ACCOUNT NUMBER INPUT"
    When "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/background/{data:producer-onboarding.agentUid}"

  # ---------- Step 4: Background ----------

  @principalAgent
  Scenario: Background questions must all be answered
    Given "producer-onboarding.agentUid" was stored earlier in this run
    And "producer-onboarding.agentOnboarded" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/agentflow/background/{data:producer-onboarding.agentUid}"
    And the browser is on the "Agent Background Page"
    # The answers load late and can clear the messages, so Next is clicked again until they show
    And "NEXT BUTTON" is clicked until "LAST REQUIRED MESSAGE" is visible
    Then the number of "REQUIRED MESSAGES" is 5
    When "QUESTION1 NO ANSWER" is clicked
    And "QUESTION2 NO ANSWER" is clicked
    And "QUESTION3 NO ANSWER" is clicked
    And "QUESTION4 NO ANSWER" is clicked
    And "QUESTION5 NO ANSWER" is clicked
    Then the number of "REQUIRED MESSAGES" is 0
    When "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/terms-conditions/{data:producer-onboarding.agentUid}"

  # ---------- Step 5: Terms & Conditions ----------

  # Known bug: the agreements show placeholders such as [AGENCY_NAME] instead of the agent's details
  # @principalAgent @fail
  # Scenario: The producer agreements show the agent's own details
  #   (sign in as the agent and open Terms & Conditions as in the scenario below)
  #   When "REVIEW ALL DOCUMENTS BUTTON" is clicked
  #   And the item "Corporate Agent Acknowledgement" is clicked in the list "DOCUMENT BUTTONS"
  #   Then "Mendes Benefit Partners" is contained in the text of "DOCUMENTS DIALOG"
  #   And "22 Drayton St" is contained in the text of "DOCUMENTS DIALOG"
  #   And "[AGENCY_NAME]" is not contained in the text of "DOCUMENTS DIALOG"

  @smoke @portalAdmin @principalAgent
  Scenario: Agent reviews the agreements, signs and completes onboarding
    Given "producer-onboarding.agentUid" was stored earlier in this run
    And "producer-onboarding.agentOnboarded" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "/agentflow/terms-conditions/{data:producer-onboarding.agentUid}"
    And the browser is on the "Agent Terms and Conditions Page"
    Then "Review Producer Agreements" is displayed in "REVIEW AGREEMENTS HEADING"
    And "REVIEW ALL DOCUMENTS BUTTON" is enabled
    And "REVIEWED CHECKBOX" is disabled
    And the items of "ACKNOWLEDGEMENT TITLES" are, in order:
      | text                                                  |
      | Background Information.                               |
      | Consent to Electronic Communications and Signatures. |
      | W9 Certification.                                     |
    And "SUBMIT BUTTON" is disabled
    # Each agreement is read to the end
    When "REVIEW ALL DOCUMENTS BUTTON" is clicked
    And the item "Corporate Agent Acknowledgement" is clicked in the list "DOCUMENT BUTTONS"
    And "DOCUMENTS DIALOG" is scrolled to the end
    And the item "Principal Agent Agreement" is clicked in the list "DOCUMENT BUTTONS"
    And "DOCUMENTS DIALOG" is scrolled to the end
    And "DONE REVIEWING BUTTON" is clicked
    Then the number of "REVIEWED BADGES" is 2
    And "REVIEWED CHECKBOX" is enabled
    When "REVIEWED LABEL" is clicked
    And "ACKNOWLEDGEMENT1" is clicked
    And "ACKNOWLEDGEMENT2" is clicked
    And "ACKNOWLEDGEMENT3" is clicked
    Then "REVIEWED CHECKBOX" is marked as selected
    When "TYPE SIGNATURE OPTION" is clicked
    And "Someone Else" is entered in "SIGNATURE NAME INPUT"
    And the key "Tab" is pressed in "SIGNATURE NAME INPUT"
    Then "Typed name must match exactly the name below." is displayed in "SIGNATURE ERROR"
    And "Clara Mendes" is displayed in "SIGNATURE EXPECTED NAME"
    And "SUBMIT BUTTON" is disabled
    When "Clara Mendes" is entered in "SIGNATURE NAME INPUT"
    And the key "Tab" is pressed in "SIGNATURE NAME INPUT"
    Then "SIGNATURE ERROR" is not visible
    And "SUBMIT BUTTON" is enabled
    When "SUBMIT BUTTON" is clicked
    Then the page URL contains "/agentflow/congratulations/"
    And "true" is stored as "producer-onboarding.agentOnboarded"
    And the browser is on the "Agent Onboarding Complete Page"
    And "SUCCESS TITLE" is visible
    And "CONGRATULATIONS" is visible
    And "CONFIRMATION EMAIL NOTE" is visible
    # The Portal Admin sees the agent as Active
    Given the browser is on the "LS Trust Login Page"
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "RESULTS COUNT" is visible
    And "FILTERS BUTTON" is clicked until "AGENT NAME FILTER" is visible
    And "Mendes" is entered in "AGENT NAME FILTER"
    And "92{RUN_DIGITS}" is entered in "AGENT NPN FILTER"
    And the key "Enter" is pressed in "AGENT NPN FILTER"
    Then "NPN FILTER CHIP" is visible
    And the item of "AGENT ROWS" with the text "92{RUN_DIGITS}" contains "active"
    And the item of "AGENT ROWS" with the text "92{RUN_DIGITS}" contains "Mendes Benefit Partners"

  # ---------- After onboarding ----------

  @principalAgent
  Scenario: The agent receives the Onboarding Complete email
    Given "producer-onboarding.agentOnboarded" was stored earlier in this run
    Then an email with the subject "Onboarding Complete: Start Selling Today" is received by "{data:producer-onboarding.agentEmail}"

  # Known bug: DOB shown as a raw timestamp, Line of Business as "group_sales"
  # @portalAdmin @fail
  # Scenario: Agent Details shows the onboarding data in a readable format
  #   (sign in as the Portal Admin and open "{data:producer-onboarding.agentRecord}" on the "Agent Record Page")
  #   Then "04/18/1986" is contained in the text of "DATE OF BIRTH"
  #   And "_" is not contained in the text of "LINE OF BUSINESS"

  # Known bug: agency page shows the full routing and account numbers
  # @portalAdmin @fail
  # Scenario: The agency bank account and routing numbers are masked
  #   (sign in as the Portal Admin and open "{data:producer-onboarding.agentRecord}" on the "Agent Record Page")
  #   When "AGENCY LINK" is clicked
  #   Then "110000000" is not contained in the text of "ROUTING NUMBER"
  #   And "0000" is contained in the text of "ROUTING NUMBER"
  #   And "000123456789" is not contained in the text of "ACCOUNT NUMBER"
  #   And "6789" is contained in the text of "ACCOUNT NUMBER"

  @portalAdmin
  Scenario: The agent record lists the onboarding documents and the emails sent
    Given "producer-onboarding.agentOnboarded" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "{data:producer-onboarding.agentRecord}"
    And the browser is on the "Agent Record Page"
    And "DOCUMENTS TAB" is clicked
    Then the item of "TABLE ROWS" with the text "Producer_Onboard_Attestations" contains "Attestations"
    And the item of "TABLE ROWS" with the text "Producer_Onboard_Attestations" contains "System"
    And the item of "TABLE ROWS" with the text "Producer_Onboard_Attestations" contains "{DATE+0}"
    And the item of "TABLE ROWS" with the text "w9-form" contains "W-9"
    And the item of "TABLE ROWS" with the text "w9-form" contains "Mendes, Clara"
    And the item of "TABLE ROWS" with the text "w9-form" contains "{DATE+0}"
    And the item of "TABLE ROWS" with the text "evidence-of-coverage" contains "Mendes, Clara"
    And the item of "TABLE ROWS" with the text "evidence-of-coverage" contains "{DATE+0}"
    And the item of "TABLE ROWS" with the text "agency-logo" contains "Mendes, Clara"
    And the item of "TABLE ROWS" with the text "agency-logo" contains "{DATE+0}"
    When "EMAILS TAB" is clicked
    Then the item of "TABLE ROWS" with the text "It's Time To Onboard: Start Now" contains "Sent"
    And the item of "TABLE ROWS" with the text "It's Time To Onboard: Start Now" contains "{DATE+0}"
    And the item of "TABLE ROWS" with the text "Onboarding Complete: Start Selling Today" contains "Sent"
    And the item of "TABLE ROWS" with the text "Onboarding Complete: Start Selling Today" contains "{DATE+0}"

  # ---------- Agent Set-Up: onboarding completed on the agent's behalf ----------

  @portalAdmin
  Scenario: Portal Admin completes Steps 1 to 4 for a second agent with Agent Set-Up
    Given "producer-onboarding.secondAgentUid" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "ADD AGENT BUTTON" is clicked until the page URL contains "/agentflow"
    And the browser is on the "Agent Information Page"
    And "PRINCIPAL AGENT YES" is checked
    And these values are entered:
      | element              | value                     |
      | NPN INPUT            | 91{RUN_DIGITS}            |
      | FIRST NAME INPUT     | Marcus                    |
      | LAST NAME INPUT      | Hale                      |
      | DATE OF BIRTH INPUT  | 07/09/1982                |
      | EMAIL INPUT          | {EMAIL:agent2-{RUN}}      |
      | MOBILE PHONE INPUT   | 9125552460                |
      | WEBSITE SUFFIX INPUT | marcus-hale-{RUN_LETTERS} |
      | ADDRESS1 INPUT       | 40 Abercorn St            |
      | CITY INPUT           | Savannah                  |
    And "src/test/resources/test-files/agency-logo.png" is uploaded to "AGENT LOGO FILE INPUT"
    And "Georgia" is typed and chosen in "STATE SELECT"
    And "31401" is entered in "ZIP CODE INPUT"
    And "SAME AS BUSINESS ADDRESS" is checked
    And "LINE OF BUSINESS GROUP" is checked
    And "Upload complete" is contained in the text of "AGENT LOGO UPLOAD"
    And "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/license/"
    And the last part of the page URL is stored as "producer-onboarding.secondAgentUid"
    And "{EMAIL:agent2-{RUN}}" is stored as "producer-onboarding.secondAgentEmail"
    # Step 2: License and E&O
    And the browser is on the "Agent License and E&O Page"
    When "ADD LICENSES BUTTON" is clicked
    And "RESIDENT RADIO" is checked
    And "Individual" is typed and chosen in "LICENSE ENTITY SELECT"
    And "Georgia" is typed and chosen in "LICENSE STATE SELECT"
    And "GB{RUN_DIGITS}" is entered in "LICENSE NUMBER INPUT"
    And "01-01-{YEAR}" is entered in "LICENSE EFFECTIVE DATE INPUT"
    And the key "Tab" is pressed in "LICENSE EFFECTIVE DATE INPUT"
    And "12-31-{YEAR+1}" is entered in "LICENSE EXPIRATION DATE INPUT"
    And the key "Tab" is pressed in "LICENSE EXPIRATION DATE INPUT"
    And "LICENSE NUMBER LABEL" is clicked
    And "DIALOG SAVE BUTTON" is clicked
    Then "LICENSE DIALOG" is not visible
    And the item of "LICENSE ROWS" with the text "GB{RUN_DIGITS}" contains "Georgia"
    When "Harbor Mutual" is entered in "EO CARRIER NAME INPUT"
    And "EB{RUN_DIGITS}" is entered in "EO POLICY NUMBER INPUT"
    And "COVERAGE YES" is checked
    And "Marcus Hale" is entered in "POLICYHOLDER INPUT"
    And "01-01-{YEAR}" is entered in "EO EFFECTIVE DATE INPUT"
    And the key "Tab" is pressed in "EO EFFECTIVE DATE INPUT"
    And "12-31-{YEAR+1}" is entered in "EO EXPIRATION DATE INPUT"
    And the key "Tab" is pressed in "EO EXPIRATION DATE INPUT"
    And "EO CARRIER NAME LABEL" is clicked
    And "src/test/resources/test-files/evidence-of-coverage.pdf" is uploaded to "EO DOCUMENTS FILE INPUT"
    Then "Upload complete" is contained in the text of "EO DOCUMENTS UPLOAD"
    When "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/agency-information/{data:producer-onboarding.secondAgentUid}"
    # Step 3: Agency Information
    And the browser is on the "Agent Agency Information Page"
    When "Hale Benefit Group" is entered in "AGENCY NAME INPUT"
    And "STANDARD CATEGORY" is clicked
    And "src/test/resources/test-files/agency-logo.png" is uploaded to "AGENCY LOGO FILE INPUT"
    And "SAME AS PRINCIPAL AGENT" is checked
    And these values are entered:
      | element                      | value        |
      | ACCOUNT HOLDER INPUT         | Marcus Hale  |
      | ROUTING NUMBER INPUT         | 110000000    |
      | ACCOUNT NUMBER INPUT         | 000123456790 |
      | CONFIRM ACCOUNT NUMBER INPUT | 000123456790 |
    And "CHECKING ACCOUNT" is clicked
    And "W9 MANUAL" is clicked
    And "src/test/resources/test-files/w9-form.pdf" is uploaded to "W9 FILE INPUT"
    Then "Upload complete" is contained in the text of "W9 UPLOAD"
    And "Upload complete" is contained in the text of "AGENCY LOGO UPLOAD"
    And "ADMIN FIRST NAME INPUT" has the value "Marcus"
    When "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/background/{data:producer-onboarding.secondAgentUid}"
    # Step 4: Background offers saving for later or inviting the agent, not Next
    And the browser is on the "Agent Background Page"
    And "SAVE AND EXIT BUTTON" is enabled
    And "SAVE AND SEND BUTTON" is enabled
    And the number of "NEXT BUTTON" is 0
    When "QUESTION1 NO ANSWER" is clicked
    And "QUESTION2 NO ANSWER" is clicked
    And "QUESTION3 NO ANSWER" is clicked
    And "QUESTION4 NO ANSWER" is clicked
    And "QUESTION5 NO ANSWER" is clicked
    Then the number of "REQUIRED MESSAGES" is 0
    When "SAVE AND EXIT BUTTON" is clicked
    Then the page URL does not contain "/background/"
    And "true" is stored as "producer-onboarding.secondAgentStepsSaved"
    # Listed as Incomplete
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "RESULTS COUNT" is visible
    And "FILTERS BUTTON" is clicked until "AGENT NAME FILTER" is visible
    And "Hale" is entered in "AGENT NAME FILTER"
    And "91{RUN_DIGITS}" is entered in "AGENT NPN FILTER"
    And the key "Enter" is pressed in "AGENT NPN FILTER"
    Then "NPN FILTER CHIP" is visible
    And the item of "AGENT ROWS" with the text "91{RUN_DIGITS}" contains "Hale, Marcus"
    And the item of "AGENT ROWS" with the text "91{RUN_DIGITS}" contains "incomplete"

  @portalAdmin
  Scenario: Save and Send Invitation to Onboard sends the second agent to sign the terms
    Given "producer-onboarding.secondAgentStepsSaved" was stored earlier in this run
    And "producer-onboarding.secondAgentInvited" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/agentflow/background/{data:producer-onboarding.secondAgentUid}"
    And the browser is on the "Agent Background Page"
    Then "SAVE AND SEND BUTTON" is visible
    And "QUESTION1 NO" is marked as selected
    And "QUESTION2 NO" is marked as selected
    And "QUESTION3 NO" is marked as selected
    And "QUESTION4 NO" is marked as selected
    And "QUESTION5 NO" is marked as selected
    When "SAVE AND SEND BUTTON" is clicked
    Then the page URL contains "/agentflow/invite-onboard-success"
    And "true" is stored as "producer-onboarding.secondAgentInvited"
    And the browser is on the "Agent Invite Success Page"
    And "SUCCESS TITLE" is visible
    And "MESSAGE" is visible
    And "PROCEED TO HOME BUTTON" is visible
    And an email with the subject "It's Time To Onboard: Start Now" is received by "{data:producer-onboarding.secondAgentEmail}"

  @portalAdmin @principalAgent
  Scenario: The second agent signs the terms and becomes Active
    Given "producer-onboarding.secondAgentInvited" was stored earlier in this run
    And "producer-onboarding.secondAgentOnboarded" has not been stored yet in this run
    # The invitation link works once, so a retry after the activation cannot start again
    And "producer-onboarding.secondAgentActivated" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    # The invitation link uses the second agent's own website suffix
    When the link with "/marcus-hale-{RUN_LETTERS}/onboarding-invitation?" in the email with the subject "It's Time To Onboard: Start Now" to "{data:producer-onboarding.secondAgentEmail}" is opened
    And the browser is on the "Account Activation Page"
    And "SEND CODE BUTTON" is clicked
    And the page URL contains "/verification-code"
    And the code emailed to "{data:producer-onboarding.secondAgentEmail}" is entered in "CODE BOXES"
    And "VERIFY CODE BUTTON" is clicked
    And the page URL contains "/change-password"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "NEW PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "CONFIRM PASSWORD INPUT"
    And "PASSWORD SUBMIT BUTTON" is clicked
    # The details the Portal Admin entered in Steps 1 to 4 are kept
    Then the page URL contains "/agentflow/{data:producer-onboarding.secondAgentUid}"
    And "true" is stored as "producer-onboarding.secondAgentActivated"
    And the browser is on the "Agent Information Page"
    And "NPN INPUT" has the value "91{RUN_DIGITS}"
    And "LAST NAME INPUT" has the value "Hale"
    When "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/license/{data:producer-onboarding.secondAgentUid}"
    And the browser is on the "Agent License and E&O Page"
    And the number of "LICENSE ROWS" is 1
    And the item of "LICENSE ROWS" with the text "GB{RUN_DIGITS}" contains "Georgia"
    And "EO POLICY NUMBER INPUT" has the value "EB{RUN_DIGITS}"
    When "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/agency-information/{data:producer-onboarding.secondAgentUid}"
    And the browser is on the "Agent Agency Information Page"
    And "AGENCY NAME INPUT" has the value "Hale Benefit Group"
    And "W9 ROW" is visible
    When "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/background/{data:producer-onboarding.secondAgentUid}"
    And the browser is on the "Agent Background Page"
    And "QUESTION1 NO" is marked as selected
    And "QUESTION2 NO" is marked as selected
    And "QUESTION3 NO" is marked as selected
    And "QUESTION4 NO" is marked as selected
    And "QUESTION5 NO" is marked as selected
    When "NEXT BUTTON" is clicked
    Then the page URL contains "/agentflow/terms-conditions/{data:producer-onboarding.secondAgentUid}"
    And the browser is on the "Agent Terms and Conditions Page"
    And "REVIEW AGREEMENTS HEADING" is visible
    And "SUBMIT BUTTON" is disabled
    When "REVIEW ALL DOCUMENTS BUTTON" is clicked
    And the item "Corporate Agent Acknowledgement" is clicked in the list "DOCUMENT BUTTONS"
    And "DOCUMENTS DIALOG" is scrolled to the end
    And the item "Principal Agent Agreement" is clicked in the list "DOCUMENT BUTTONS"
    And "DOCUMENTS DIALOG" is scrolled to the end
    And "DONE REVIEWING BUTTON" is clicked
    And "REVIEWED LABEL" is clicked
    And "ACKNOWLEDGEMENT1" is clicked
    And "ACKNOWLEDGEMENT2" is clicked
    And "ACKNOWLEDGEMENT3" is clicked
    And "REVIEWED CHECKBOX" is marked as selected
    And "TYPE SIGNATURE OPTION" is clicked
    And "Marcus Hale" is entered in "SIGNATURE NAME INPUT"
    And the key "Tab" is pressed in "SIGNATURE NAME INPUT"
    And "SUBMIT BUTTON" is enabled
    And "SUBMIT BUTTON" is clicked
    Then the page URL contains "/agentflow/congratulations/"
    And "true" is stored as "producer-onboarding.secondAgentOnboarded"
    And the browser is on the "Agent Onboarding Complete Page"
    And "SUCCESS TITLE" is visible
    And "CONGRATULATIONS" is visible
    # The Portal Admin sees the second agent as Active
    Given the browser is on the "LS Trust Login Page"
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers"
    And the browser is on the "Producers Page"
    And "RESULTS COUNT" is visible
    And "FILTERS BUTTON" is clicked until "AGENT NAME FILTER" is visible
    And "Hale" is entered in "AGENT NAME FILTER"
    And "91{RUN_DIGITS}" is entered in "AGENT NPN FILTER"
    And the key "Enter" is pressed in "AGENT NPN FILTER"
    Then "NPN FILTER CHIP" is visible
    And the item of "AGENT ROWS" with the text "91{RUN_DIGITS}" contains "active"
    And the item of "AGENT ROWS" with the text "91{RUN_DIGITS}" contains "Hale Benefit Group"
