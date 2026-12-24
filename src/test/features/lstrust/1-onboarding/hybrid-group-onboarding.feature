@regression @groupOnboarding
Feature: Group Onboarding (Hybrid)
  Portal Admin adds a Hybrid group and invites the Group Admin.
  Group Admin activates the account and completes Company Details, Enrollment Dates and Member Census.

  # ---------- Add New Employer Group ----------

  @smoke @portalAdmin
  Scenario: Add New Employer Group page shows every Hybrid field, section and action
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/groups/add-account"
    And the browser is on the "Add Group Page"
    Then "PAGE TITLE" is visible
    And "PAGE DESCRIPTION" is visible
    And "GROUP CATEGORY LABEL" is visible
    And "TRADITIONAL CATEGORY" is visible
    And "HYBRID CATEGORY" is visible
    And "SEND TO GROUP BUTTON" is visible
    When "HYBRID CATEGORY" is checked
    Then "HYBRID CATEGORY" is marked as selected
    # Each input is found by its label, so the labels are checked too
    And "AGENT SELECT" is visible
    And "AGENCY INPUT" is visible
    And "EFFECTIVE DATE INPUT" is editable
    And "GROUP NAME INPUT" is editable
    And "ELIGIBLE MEMBER COUNT INPUT" is editable
    And "ADDRESS1 INPUT" is editable
    And "ADDRESS2 INPUT" is editable
    And "CITY INPUT" is editable
    And "STATE SELECT" is visible
    And "ZIP CODE INPUT" is editable
    And "GROUP ADMIN FIRST NAME INPUT" is editable
    And "GROUP ADMIN MIDDLE NAME INPUT" is editable
    And "GROUP ADMIN LAST NAME INPUT" is editable
    And "GROUP ADMIN TITLE INPUT" is editable
    And "GROUP ADMIN EMAIL INPUT" is editable
    And "GROUP ADMIN PHONE INPUT" is editable
    And "AGENT REQUIRED MARKER" is visible
    And "AGENCY REQUIRED MARKER" is visible
    And "EFFECTIVE DATE REQUIRED MARKER" is visible
    And "GROUP NAME REQUIRED MARKER" is visible
    And "ELIGIBLE MEMBER COUNT REQUIRED MARKER" is visible
    And "ADDRESS1 REQUIRED MARKER" is visible
    And "CITY REQUIRED MARKER" is visible
    And "STATE REQUIRED MARKER" is visible
    And "ZIP CODE REQUIRED MARKER" is visible
    And "GROUP ADMIN FIRST NAME REQUIRED MARKER" is visible
    And "GROUP ADMIN LAST NAME REQUIRED MARKER" is visible
    And "GROUP ADMIN EMAIL REQUIRED MARKER" is visible
    And "GROUP ADMIN PHONE REQUIRED MARKER" is visible
    And "ADDRESS2 REQUIRED MARKER" is not visible
    And "GROUP ADMIN MIDDLE NAME REQUIRED MARKER" is not visible
    And "GROUP ADMIN TITLE REQUIRED MARKER" is not visible
    And "Group Information" is contained in the text of "GROUP INFORMATION SECTION"
    And "Group Administrator Information" is contained in the text of "GROUP ADMIN INFO SECTION"
    And "PRODUCTS CARRIERS SECTION" is not visible
    And "SEND TO GROUP BUTTON" is enabled
    And "START GROUP SET UP BUTTON" is enabled

  @portalAdmin
  Scenario: Mandatory fields are flagged when an empty Hybrid group is sent
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/groups/add-account"
    And the browser is on the "Add Group Page"
    And "HYBRID CATEGORY" is checked
    And "SEND TO GROUP BUTTON" is clicked
    Then each element displays its text:
      | element                      | text     |
      | AGENCY ERROR                 | Required |
      | EFFECTIVE DATE ERROR         | Required |
      | GROUP NAME ERROR             | Required |
      | ELIGIBLE MEMBER COUNT ERROR  | Required |
      | CITY ERROR                   | Required |
      | ZIP CODE ERROR               | Required |
      | GROUP ADMIN FIRST NAME ERROR | Required |
      | GROUP ADMIN LAST NAME ERROR  | Required |
      | GROUP ADMIN EMAIL ERROR      | Required |
    And the page URL contains "/groups/add-account"
    And "SEND TO GROUP BUTTON" is visible

  @portalAdmin
  Scenario Outline: Add Group refuses "<value>" in <field>
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/groups/add-account"
    And the browser is on the "Add Group Page"
    And "HYBRID CATEGORY" is checked
    And "<value>" is entered in "<field>"
    And the key "Tab" is pressed in "<field>"
    And "SEND TO GROUP BUTTON" is clicked
    Then "<message>" is displayed in "<error>"
    And the page URL contains "/groups/add-account"

    Examples:
      | field                       | value             | error                       | message                            |
      | EFFECTIVE DATE INPUT        | {MID_OF_MONTH+2}  | EFFECTIVE DATE ERROR        | Value must be the first of a month |
      | ELIGIBLE MEMBER COUNT INPUT | abc               | ELIGIBLE MEMBER COUNT ERROR | Invalid integer                    |
      | ELIGIBLE MEMBER COUNT INPUT | 1.5               | ELIGIBLE MEMBER COUNT ERROR | Invalid integer                    |
      | ZIP CODE INPUT              | 123               | ZIP CODE ERROR              | Invalid Zipcode                    |
      | ZIP CODE INPUT              | abcde             | ZIP CODE ERROR              | Invalid Zipcode                    |
      | GROUP ADMIN EMAIL INPUT     | laura.whitfield@  | GROUP ADMIN EMAIL ERROR     | Invalid email                      |
      | GROUP ADMIN PHONE INPUT     | 12345             | GROUP ADMIN PHONE ERROR     | Invalid phone number               |

    # Known bug 22: 0 and -5 are accepted in Eligible Member Count with no message
    # @fail
    # Examples:
    #   | field                       | value | error                       | message         |
    #   | ELIGIBLE MEMBER COUNT INPUT | 0     | ELIGIBLE MEMBER COUNT ERROR | Invalid integer |
    #   | ELIGIBLE MEMBER COUNT INPUT | -5    | ELIGIBLE MEMBER COUNT ERROR | Invalid integer |

  @portalAdmin
  Scenario: An effective date typed without separators is formatted as a date
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/groups/add-account"
    And the browser is on the "Add Group Page"
    And "HYBRID CATEGORY" is checked
    And "{FIRST_OF_MONTH+1|MMDDYYYY}" is typed in "EFFECTIVE DATE INPUT"
    And the key "Tab" is pressed in "EFFECTIVE DATE INPUT"
    Then "EFFECTIVE DATE INPUT" has the value "{FIRST_OF_MONTH+1}"

  @portalAdmin
  Scenario: A Group Admin email that already belongs to a portal user is rejected
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/groups/add-account"
    And the browser is on the "Add Group Page"
    And "HYBRID CATEGORY" is checked
    And "{ENV:PORTAL_ADMIN_EMAIL}" is entered in "GROUP ADMIN EMAIL INPUT"
    And the key "Tab" is pressed in "GROUP ADMIN EMAIL INPUT"
    Then "A User with this email address already exists" is displayed in "GROUP ADMIN EMAIL ERROR"

  @portalAdmin
  Scenario: Products & Carriers is offered for Traditional and not for Hybrid
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/groups/add-account"
    And the browser is on the "Add Group Page"
    And "TRADITIONAL CATEGORY" is checked
    Then "PRODUCTS CARRIERS SECTION" is visible
    When "HYBRID CATEGORY" is checked
    Then "PRODUCTS CARRIERS SECTION" is not visible

  @portalAdmin
  Scenario Outline: An agent with status "<status>" is not offered as the selling agent
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/admin/producers?filters=agentStatus%3D<status>&table=value%3DallAgentsQueue"
    And the browser is on the "Producers Page"
    And "RESULTS COUNT" is visible
    And "<status>" is contained in the text of "FIRST ROW"
    And the text of "FIRST AGENT NAME" is stored as "group-onboarding.<status>AgentName"
    And the browser opens "/groups/add-account"
    And the browser is on the "Add Group Page"
    And "HYBRID CATEGORY" is checked
    And "AGENT SELECT" is clicked
    And "{data:group-onboarding.<status>AgentName}" is typed in "AGENT SEARCH INPUT"
    Then "NO OPTIONS MESSAGE" is visible
    And the number of "AGENT OPTIONS" is 0

    Examples:
      | status     |
      | invited    |
      | terminated |

  @portalAdmin
  Scenario: An active, licensed agent can be picked and the agency is filled in
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/groups/add-account"
    And the browser is on the "Add Group Page"
    And "HYBRID CATEGORY" is checked
    And "Fernandez, Dolan" is typed and chosen in "AGENT SELECT"
    Then "Fernandez, Dolan" is contained in the text of "AGENT SELECT"
    And "AGENCY INPUT" has a value
    And "AGENT ERROR" is not visible

  @smoke @portalAdmin
  Scenario: Portal Admin creates a Hybrid group and the Group Admin is invited
    Given "group-onboarding.groupId" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/groups/add-account"
    And the browser is on the "Add Group Page"
    And "HYBRID CATEGORY" is checked
    And "Fernandez, Dolan" is typed and chosen in "AGENT SELECT"
    And these values are entered:
      | element                      | value                         |
      | EFFECTIVE DATE INPUT         | {FIRST_OF_MONTH+2}            |
      | GROUP NAME INPUT             | Harborview Family Dental {RUN} |
      | ELIGIBLE MEMBER COUNT INPUT  | 3                             |
      | ADDRESS1 INPUT               | 410 Abercorn St               |
    And the key "Tab" is pressed in "ADDRESS1 INPUT"
    And "Savannah" is entered in "CITY INPUT"
    And "Georgia" is typed and chosen in "STATE SELECT"
    And these values are entered:
      | element                      | value                |
      | ZIP CODE INPUT               | 31401                |
      | GROUP ADMIN FIRST NAME INPUT | Laura                |
      | GROUP ADMIN LAST NAME INPUT  | Whitfield            |
      | GROUP ADMIN TITLE INPUT      | Office Manager       |
      | GROUP ADMIN EMAIL INPUT      | {EMAIL:gadmin{RUN}}  |
      | GROUP ADMIN PHONE INPUT      | 9125552390           |
    And the key "Tab" is pressed in "GROUP ADMIN PHONE INPUT"
    Then "Fernandez, Dolan" is contained in the text of "AGENT SELECT"
    And "AGENCY INPUT" has a value
    And "EFFECTIVE DATE INPUT" has the value "{FIRST_OF_MONTH+2}"
    And "GROUP NAME INPUT" has the value "Harborview Family Dental {RUN}"
    And "ELIGIBLE MEMBER COUNT INPUT" has the value "3"
    And "ADDRESS1 INPUT" has the value "410 Abercorn St"
    And "CITY INPUT" has the value "Savannah"
    And "Georgia" is contained in the text of "STATE SELECT"
    And "ZIP CODE INPUT" has the value "31401"
    And "GROUP ADMIN FIRST NAME INPUT" has the value "Laura"
    And "GROUP ADMIN LAST NAME INPUT" has the value "Whitfield"
    And "GROUP ADMIN EMAIL INPUT" has the value "{EMAIL:gadmin{RUN}}"
    And "(912) 555-2390" is contained in the value of "GROUP ADMIN PHONE INPUT"
    And the number of "FIELD ERRORS" is 0
    When "{DATE+0}" is stored as "group-onboarding.groupCreatedAt"
    And "SEND TO GROUP BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/invite-success/"
    And the last part of the page URL is stored as "group-onboarding.groupId"
    And "Harborview Family Dental {RUN}" is stored as "group-onboarding.groupName"
    And "{EMAIL:gadmin{RUN}}" is stored as "group-onboarding.gaEmail"
    And "{FIRST_OF_MONTH+2}" is stored as "group-onboarding.effectiveDate"
    And the browser is on the "Group Invite Success Page"
    And "SUCCESS TITLE" is visible
    And "Harborview Family Dental {RUN}" is contained in the text of "ADDED MESSAGE"
    And "Laura Whitfield" is contained in the text of "EMAIL SENT MESSAGE"
    And "STATUS HINT" is visible
    And "ADD ANOTHER GROUP LINK" is visible
    And "HOME LINK" is visible
    When the browser opens "/view-account/{data:group-onboarding.groupId}"
    And the browser is on the "Group Account Page"
    Then "Harborview Family Dental {RUN}" is displayed in "ACCOUNT NAME"
    And "pending" is displayed in "ACCOUNT STATUS"
    And "{FIRST_OF_MONTH+2|MMM D, YYYY}" is contained in the text of "EFFECTIVE DATE"
    And "Fernandez, Dolan" is contained in the text of "AGENT"
    And "410 Abercorn St, Savannah, GA 31401" is contained in the text of "BUSINESS ADDRESS"
    And "Laura Whitfield" is displayed in "GROUP ADMIN NAME"
    And an email with the subject "It's Time: Set Up Your Group Account Now" is received by "{data:group-onboarding.gaEmail}"

  @portalAdmin
  Scenario Outline: The new group is found in the "<list>" list
    Given "group-onboarding.groupId" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/groups/manage-accounts"
    And the browser is on the "Group Lists Page"
    And "RESULTS COUNT" is visible
    And "LIST SELECTOR" is clicked
    And the item "<list>" is clicked in the list "LIST OPTIONS"
    And "FILTERS BUTTON" is clicked until "ACCOUNT NAME FILTER" is visible
    And "{data:group-onboarding.groupName}" is entered in "ACCOUNT NAME FILTER"
    And the key "Enter" is pressed in "ACCOUNT NAME FILTER"
    Then the number of "TABLE ROWS" is 1
    And the item of "TABLE ROWS" with the text "{data:group-onboarding.groupName}" contains "Whitfield, Laura"
    And the item of "TABLE ROWS" with the text "{data:group-onboarding.groupName}" contains "Fernandez, Dolan"
    And the item of "TABLE ROWS" with the text "{data:group-onboarding.groupName}" contains "{data:group-onboarding.effectiveDate}"
    And the item of "TABLE ROWS" with the text "{data:group-onboarding.groupName}" contains "pending"

    Examples:
      | list           |
      | Group Accounts |
      | Hybrid Groups  |

  # ---------- Group Admin activation ----------

  @groupAdmin
  Scenario: A wrong verification code is rejected with a clear message
    Given "group-onboarding.groupId" was stored earlier in this run
    And "group-onboarding.gaActivated" has not been stored yet in this run
    When the link with "/account-invitation?" in the email with the subject "It's Time: Set Up Your Group Account Now" to "{data:group-onboarding.gaEmail}" is opened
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
  # @groupAdmin @fail
  # Scenario: The code 000000 is rejected with a clear message
  #   Same steps as the wrong code scenario above, with the code "000000"

  @smoke @groupAdmin
  Scenario: Group Admin activates the account with a strong password
    Given "group-onboarding.groupId" was stored earlier in this run
    # The invitation link works once, so a retry after the activation cannot start again
    And "group-onboarding.gaActivated" has not been stored yet in this run
    When the link with "/account-invitation?" in the email with the subject "It's Time: Set Up Your Group Account Now" to "{data:group-onboarding.gaEmail}" is opened
    And the browser is on the "Account Activation Page"
    And "SEND CODE BUTTON" is clicked
    And the page URL contains "/verification-code"
    And the code emailed to "{data:group-onboarding.gaEmail}" is entered in "CODE BOXES"
    And "VERIFY CODE BUTTON" is clicked
    Then the page URL contains "/change-password"
    And "PASSWORD HEADING" is visible
    And "PASSWORD INTRO" is visible
    And the page shows these texts:
      | text                         |
      | At least 8 characters        |
      | Contains an uppercase letter |
      | Contains a number            |
      | Contains a special character |
    And "Too weak" is displayed in "PASSWORD STRENGTH"
    And "PASSWORD SUBMIT BUTTON" is disabled
    When "short" is entered in "NEW PASSWORD INPUT"
    Then "Weak" is displayed in "PASSWORD STRENGTH"
    And "PASSWORD SUBMIT BUTTON" is disabled
    When the environment variable "LSTRUST_QA_PASSWORD" is entered in "NEW PASSWORD INPUT"
    And "Mismatch#Pass2027" is entered in "CONFIRM PASSWORD INPUT"
    And the key "Tab" is pressed in "CONFIRM PASSWORD INPUT"
    Then "Passwords must match" is displayed in "PASSWORD MISMATCH ERROR"
    And "PASSWORD SUBMIT BUTTON" is disabled
    When the environment variable "LSTRUST_QA_PASSWORD" is entered in "CONFIRM PASSWORD INPUT"
    Then "Strong" is displayed in "PASSWORD STRENGTH"
    And "PASSWORD MISMATCH ERROR" is not visible
    And "PASSWORD SUBMIT BUTTON" is enabled
    When "PASSWORD SUBMIT BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/company-details/{data:group-onboarding.groupId}"
    And "true" is stored as "group-onboarding.gaActivated"
    And the browser is on the "Welcome Modal"
    And the items of "TIPS" are, in order:
      | text                                                            |
      | Setting up your group and members should take about 15 minutes |
      | The set-up steps display on the top progress bar               |
      | Log out and finish later if you need to                        |
      | Phone, email or chat support is available                      |
    When "CLOSE BUTTON" is clicked
    Then "MODAL" is not visible
    And the browser is on the "Portal Shell"
    And "Group Admin" is displayed in "USER ROLE"
    And the browser is on the "Hybrid Company Details Page"
    And "Company Details" is contained in the text of "COMPANY DETAILS TAB"

  # ---------- Set-up step 1: Company Details ----------

  # Once Company Details is saved, opening it goes back to the current set-up step,
  # so the checks that stay on Company Details run before the scenario that saves it

  @groupAdmin
  Scenario: Company Details cannot continue with required fields empty
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/hybrid/company-details/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Company Details Page"
    And "GROUP NAME INPUT" has the value "{data:group-onboarding.groupName}"
    And "ELIGIBLE MEMBER COUNT INPUT" is cleared
    And "NEXT BUTTON" is clicked
    Then "Required" is displayed in "ELIGIBLE MEMBER COUNT ERROR"
    And the page URL contains "/company-details/"
    And "NEXT BUTTON" is visible
    # Member wording and no help links
    And the page does not show the text "View Page Instructions"
    And the page does not show the text "Watch Video"
    And "Employee" is not contained in the text of "PAGE BODY"
    And "employee" is not contained in the text of "PAGE BODY"

  # The TIN field takes at most 9 digits, so 10 digits cannot be typed
  @groupAdmin
  Scenario Outline: The Tax ID "<tin>" is refused
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/hybrid/company-details/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Company Details Page"
    And "GROUP NAME INPUT" has the value "{data:group-onboarding.groupName}"
    And "EIN RADIO" is checked
    And "TIN INPUT" is cleared
    And "<tin>" is typed in "TIN INPUT"
    And the key "Tab" is pressed in "TIN INPUT"
    And "NEXT BUTTON" is clicked
    Then "<message>" is displayed in "TIN ERROR"
    And the page URL contains "/company-details/"

    # 503033837 is the TIN of a group created on DEV (18-Dec run)
    Examples:
      | tin        | message                                                      |
      | 12345678   | Invalid EIN                                                  |
      | 12-34A6789 | Invalid EIN                                                  |
      | 503033837  | An account with this Tax Identification Number already exists. |

  @smoke @groupAdmin
  Scenario: Company Details shows the group data and validates organisation and mailing address
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/hybrid/company-details/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Company Details Page"
    Then "GROUP NAME INPUT" has the value "{data:group-onboarding.groupName}"
    And each element contains its text:
      | element             | text             |
      | COMPANY DETAILS TAB | Company Details  |
      | ENROLLMENT DATES TAB| Enrollment Dates |
      | MEMBER CENSUS TAB   | Member Census    |
    And "ELIGIBLE MEMBER COUNT INPUT" has the value "3"
    And "ADDRESS1 INPUT" has the value "410 Abercorn St"
    And "CITY INPUT" has the value "Savannah"
    And "ZIP CODE INPUT" has the value "31401"
    And "EFFECTIVE DATE INPUT" has the value "{data:group-onboarding.effectiveDate}"
    And "Fernandez, Dolan" is contained in the text of "AGENT SELECT"
    And "GROUP ADMIN EMAIL INPUT" has the value "{data:group-onboarding.gaEmail}"
    And "AGENCY INPUT" is disabled
    And "GROUP ADMIN EMAIL INPUT" is disabled
    When "NEXT BUTTON" is clicked
    Then "Group address with address type, address line 1, city, state and zip code is required." is displayed in "ERROR MESSAGE"
    When "SAME AS BUSINESS ADDRESS" is checked
    Then "SAME AS BUSINESS ADDRESS" is marked as selected
    And "MAIL ADDRESS1 INPUT" has the value "410 Abercorn St"
    And "MAIL CITY INPUT" has the value "Savannah"
    And "MAIL ZIP CODE INPUT" has the value "31401"
    And "MAIL CITY INPUT" is disabled
    When "Other" is typed and chosen in "ORGANIZATION TYPE SELECT"
    And "NEXT BUTTON" is clicked
    Then "Required" is displayed in "OTHER EXPLAIN ERROR"
    When "Corporation" is typed and chosen in "ORGANIZATION TYPE SELECT"
    And "EIN RADIO" is checked
    And "TIN INPUT" is cleared
    And "5{RUN_DIGITS}" is typed in "TIN INPUT"
    And the key "Tab" is pressed in "TIN INPUT"
    # The TIN is masked except the last 4 digits
    Then "{RUN_DIGITS:4}" is contained in the value of "TIN INPUT"
    When "NEXT BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/enrollment-dates/{data:group-onboarding.groupId}"
    And "true" is stored as "group-onboarding.companyDetailsSaved"

  # ---------- Set-up step 2: Enrollment Dates ----------

  @groupAdmin
  Scenario: Enrollment Dates requires both dates and an end date after the start date
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/hybrid/enrollment-dates/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Enrollment Dates Page"
    Then the page shows the text "{data:group-onboarding.groupName}"
    And "Open Enrollment Start Date" is displayed in "START DATE LABEL"
    And "Open Enrollment End Date" is displayed in "END DATE LABEL"
    And "START DATE REQUIRED MARKER" is visible
    And "END DATE REQUIRED MARKER" is visible
    And "START DATE INPUT" is editable
    And "END DATE INPUT" is editable
    And "PREVIOUS BUTTON" is enabled
    And "NEXT BUTTON" is enabled
    When "START DATE INPUT" is cleared
    And the key "Tab" is pressed in "START DATE INPUT"
    And "END DATE INPUT" is cleared
    And the key "Tab" is pressed in "END DATE INPUT"
    And "NEXT BUTTON" is clicked
    Then "Required" is displayed in "START DATE ERROR"
    And "Required" is displayed in "END DATE ERROR"
    When "{DATE+10}" is entered in "START DATE INPUT"
    And the key "Tab" is pressed in "START DATE INPUT"
    And "{DATE+8}" is entered in "END DATE INPUT"
    And the key "Tab" is pressed in "END DATE INPUT"
    And "START DATE LABEL" is clicked
    And "NEXT BUTTON" is clicked
    Then "Date must be after Open Enrollment Start Date" is displayed in "END DATE ERROR"
    And the page URL contains "/enrollment-dates/"

  # Known bug: an open enrollment start date in the past is saved and set-up moves on to Member Census
  # @groupAdmin @fail
  # Scenario: Open enrollment cannot start in the past
  #   Same steps as the scenario below, with open enrollment from "{DATE-3}" to "{MID_OF_MONTH+1}";
  #   then a message is shown under the dates and the page URL still contains "/enrollment-dates/"

  # Known bug: open enrollment ending after the 15th is accepted
  # @groupAdmin @fail
  # Scenario: Open enrollment must end by the 15th of the month before the effective date
  #   Same steps as the scenario below, with open enrollment from "{DATE+10}" to "{DAY16_OF_MONTH+1}";
  #   then a message is shown under the dates and the page URL still contains "/enrollment-dates/"

  # The effective date is the 1st in two months, so the 15th of the month before is {MID_OF_MONTH+1}
  @groupAdmin
  Scenario: The end date defaults to the 15th of the month before the effective date
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/hybrid/enrollment-dates/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Enrollment Dates Page"
    Then "END DATE INPUT" has the value "{MID_OF_MONTH+1}"

  @smoke @groupAdmin
  Scenario: Valid open enrollment dates are saved
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/hybrid/enrollment-dates/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Enrollment Dates Page"
    And "{DATE+0}" is entered in "START DATE INPUT"
    And the key "Tab" is pressed in "START DATE INPUT"
    And "{MID_OF_MONTH+1}" is entered in "END DATE INPUT"
    And the key "Tab" is pressed in "END DATE INPUT"
    And "START DATE LABEL" is clicked
    Then "START DATE INPUT" has the value "{DATE+0}"
    And "END DATE INPUT" has the value "{MID_OF_MONTH+1}"
    When "NEXT BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"
    And "{DATE+0}" is stored as "group-onboarding.openEnrollmentStart"
    And "{MID_OF_MONTH+1}" is stored as "group-onboarding.openEnrollmentEnd"
    And "true" is stored as "group-onboarding.enrollmentDatesSaved"

  @groupAdmin
  Scenario: Previous and Next keep the entered data
    Given "group-onboarding.enrollmentDatesSaved" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Member Census Page"
    And "PREVIOUS BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/enrollment-dates/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Enrollment Dates Page"
    And "START DATE INPUT" has the value "{data:group-onboarding.openEnrollmentStart}"
    And "END DATE INPUT" has the value "{data:group-onboarding.openEnrollmentEnd}"
    When "NEXT BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"

  # Company Details is checked in "Company Details cannot continue with required fields empty"
  @groupAdmin
  Scenario Outline: Set-up step "<step>" uses Member wording and shows no help links
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/hybrid/<path>/{data:group-onboarding.groupId}"
    And the browser is on the "<page>"
    And "<ready>" is visible
    And "<step>" is contained in the text of "<tab>"
    Then the page does not show the text "View Page Instructions"
    And the page does not show the text "Watch Video"
    And "Employee" is not contained in the text of "PAGE BODY"
    And "employee" is not contained in the text of "PAGE BODY"

    Examples:
      | step             | path             | page                         | tab                  | ready            |
      | Enrollment Dates | enrollment-dates | Hybrid Enrollment Dates Page | ENROLLMENT DATES TAB | START DATE INPUT |
      | Member Census    | employee-census  | Hybrid Member Census Page    | MEMBER CENSUS TAB    | UPLOAD HEADING   |

  @groupAdmin
  Scenario Outline: The old "<old page>" set-up link opens the Hybrid step "<step>"
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/<old path>/{data:group-onboarding.groupId}"
    Then the page URL contains "/groups/hybrid/<path>/{data:group-onboarding.groupId}"

    Examples:
      | old page               | old path                | step             | path             |
      | Policyholder Signature | policy-holder-signature | Member Census    | employee-census  |
      | Enrollment Details     | enrollment-details      | Enrollment Dates | enrollment-dates |

    # Known bug: the old Account Details link opens Member Census instead of Company Details
    # @fail
    # Examples:
    #   | old page        | old path        | step            | path            |
    #   | Account Details | account-details | Company Details | company-details |

  # Known bug: a Hybrid Group Admin can open the Traditional Eligibility Classes and Plan Selection pages
  # @groupAdmin @fail
  # Scenario Outline: The Traditional "<old page>" link shows no Traditional page for a Hybrid group
  #   Opening "/groups/<old path>/{data:group-onboarding.groupId}" must end on "/groups/hybrid/"
  #   and the page must not show "Eligibility Classes" or "Plan Selection"
  #   (old paths: eligibility-classes, coverage-selection)

  # ---------- Set-up step 3: Member Census ----------

  @groupAdmin
  Scenario: Member Census accepts only Excel files
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Member Census Page"
    Then each element contains its text:
      | element        | text                      |
      | UPLOAD HEADING | Upload Member Census      |
      | UPLOAD GUIDE   | How to upload your census |
      | UPLOAD AREA    | Excel .xls or .xlsx       |
      | MEMBERS TABLE  | Member Name               |
      | MEMBERS TABLE  | Eligibility Class         |
    And "TEMPLATE BUTTON" is visible
    And "PREVIOUS BUTTON" is enabled
    And "COMPLETE SETUP BUTTON" is visible
    When "src/test/resources/test-files/evidence-of-coverage.pdf" is uploaded to "CENSUS FILE INPUT"
    Then "This isn't an Excel file. Use the template, saved as .xls or .xlsx." is contained in the text of "UPLOAD AREA"
    When "src/test/resources/test-files/census-notes.txt" is uploaded to "CENSUS FILE INPUT"
    Then "This isn't an Excel file. Use the template, saved as .xls or .xlsx." is contained in the text of "UPLOAD AREA"

  @groupAdmin
  Scenario: The census template downloads with its instructions
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Member Census Page"
    And "TEMPLATE BUTTON" is clicked to download the file "census-template-{RUN}.xlsx"
    Then the Excel file "census-template-{RUN}.xlsx" contains these texts:
      | text                |
      | Data File Template  |
      | Upload Instructions |
      | First Name          |
      | Middle Name         |
      | Last Name           |
      | Birthdate           |
      | Email Address       |
      | Hire Date           |
      | Sex                 |
      | Marital Status      |
      | Mobile Phone        |
      | Alternate Phone     |
      | Employee ID         |
      | Employee SSN        |
      | Address 1           |
      | Address 2           |
      | City                |
      | State               |
      | Zip Code            |

  @groupAdmin
  Scenario: Set-up cannot be completed while a census member has no email address
    Given "group-onboarding.enrollmentDatesSaved" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    And the Excel file "census-missing-email-{RUN}.xlsx" with the sheet "Data File Template" is created with these rows:
      | First Name | Middle Name | Last Name | Birthdate  | Email Address        | Hire Date  | Sex    | Marital Status | Mobile Phone   | Alternate Phone | Employee ID | Employee SSN | Address 1       | Address 2 | City     | State | Zip Code |
      | Grace      |             | Holloway  | 02-11-1991 | {EMAIL:draft1-{RUN}} | 04-01-2022 | Female | Single         | (912) 555-2404 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
      | Peter      |             | Lang      | 07-23-1983 | {EMAIL:draft2-{RUN}} | 08-15-2019 | Male   | Married        | (912) 555-2405 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
      | Henry      |             | Cole      | 11-20-1990 |                      | 01-10-2022 | Male   | Single         | (912) 555-2403 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
    When the browser opens "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Member Census Page"
    And "MEMBERS LISTED" is visible
    And all items of "MEMBER NAMES" are removed by clicking "SELECT ALL MEMBERS", "DELETE SELECTED BUTTON" and "CONFIRM DELETE BUTTON"
    And the Excel file "census-missing-email-{RUN}.xlsx" is uploaded to "CENSUS FILE INPUT"
    And "UPLOAD STATUS" is visible within 60 seconds
    And "Needs attention" is displayed in "UPLOAD STATUS"
    And "COMPLETE SETUP BUTTON" is clicked
    And "CONFIRM COMPLETE BUTTON" is clicked
    Then "All steps must be completed before set-up can be finished." is contained in the text of "ERROR MESSAGE"
    And the page URL contains "/employee-census/"
    And "COMPLETE SETUP BUTTON" is visible

  @groupAdmin
  Scenario Outline: A census row with <problem> is reported
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    And the Excel file "census-<file>-{RUN}.xlsx" with the sheet "Data File Template" is created with these rows:
      | First Name | Middle Name | Last Name   | Birthdate   | Email Address        | Hire Date  | Sex   | Marital Status | Mobile Phone   | Alternate Phone | Employee ID | Employee SSN | Address 1       | Address 2 | City     | State | Zip Code |
      | Grace      |             | Holloway    | 02-11-1991  | {EMAIL:draft1-{RUN}} | 04-01-2022 | Female| Single         | (912) 555-2404 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
      | Peter      |             | Lang        | 07-23-1983  | {EMAIL:draft2-{RUN}} | 08-15-2019 | Male  | Married        | (912) 555-2405 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
      | Henry      |             | <last name> | <birthdate> | <email>              | 01-10-2022 | <sex> | Single         | (912) 555-2403 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | <zip>    |
    When the browser opens "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Member Census Page"
    And "MEMBERS LISTED" is visible
    And all items of "MEMBER NAMES" are removed by clicking "SELECT ALL MEMBERS", "DELETE SELECTED BUTTON" and "CONFIRM DELETE BUTTON"
    And the Excel file "census-<file>-{RUN}.xlsx" is uploaded to "CENSUS FILE INPUT"
    And "UPLOAD STATUS" is visible within 60 seconds
    Then "Needs attention" is displayed in "UPLOAD STATUS"
    And "1" is displayed in "MEMBERS NEEDING ATTENTION"
    And the number of "ROW ERRORS" is 1
    And item 1 of "ROW ERRORS" contains "Henry"

    Examples:
      | problem                  | file          | last name | birthdate      | email                         | sex  | zip   |
      | no email address         | no-email      | Cole      | 11-20-1990     |                               | Male | 31401 |
      | no last name             | no-last-name  |           | 11-20-1990     | {EMAIL:memberbad-{RUN}}       | Male | 31401 |
      | no sex                   | no-sex        | Cole      | 11-20-1990     | {EMAIL:memberbad-{RUN}}       |      | 31401 |
      | an invalid zip code      | bad-zip       | Cole      | 11-20-1990     | {EMAIL:memberbad-{RUN}}       | Male | 12A   |
      | an invalid email address | bad-email     | Cole      | 11-20-1990     | chloe.bennett.everestek.com   | Male | 31401 |
      | a birth date in future   | future-birth  | Cole      | 01-01-{YEAR+3} | {EMAIL:memberbad-{RUN}}       | Male | 31401 |

    # Known bug (CENSUS_003, CENSUS_009): these rows are accepted
    # @fail
    # Examples:
    #   | problem          | file       | last name | birthdate  | email                   | sex  | zip   |
    #   | no date of birth | no-birth   | Cole      |            | {EMAIL:memberbad-{RUN}} | Male | 31401 |
    #   | no address       | no-address | Cole      | 11-20-1990 | {EMAIL:memberbad-{RUN}} | Male | 31401 |
    #   (the "no address" row also needs Address 1 left empty)

  # Known bug 53: rows with errors are added to the member list
  # @groupAdmin @fail
  # Scenario: A census row with an error is not added to the members
  #   Same steps as "A census row with no sex is reported";
  #   then "Henry" is not contained in the text of "MEMBERS TABLE"

  @groupAdmin
  Scenario: Two census rows with the same email address are reported
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    And the Excel file "census-duplicate-email-{RUN}.xlsx" with the sheet "Data File Template" is created with these rows:
      | First Name | Middle Name | Last Name | Birthdate  | Email Address        | Hire Date  | Sex    | Marital Status | Mobile Phone   | Alternate Phone | Employee ID | Employee SSN | Address 1       | Address 2 | City     | State | Zip Code |
      | Grace      |             | Holloway  | 02-11-1991 | {EMAIL:draft1-{RUN}} | 04-01-2022 | Female | Single         | (912) 555-2404 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
      | Peter      |             | Lang      | 07-23-1983 | {EMAIL:draft1-{RUN}} | 08-15-2019 | Male   | Married        | (912) 555-2405 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
    When the browser opens "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Member Census Page"
    And "MEMBERS LISTED" is visible
    And all items of "MEMBER NAMES" are removed by clicking "SELECT ALL MEMBERS", "DELETE SELECTED BUTTON" and "CONFIRM DELETE BUTTON"
    And the Excel file "census-duplicate-email-{RUN}.xlsx" is uploaded to "CENSUS FILE INPUT"
    And "UPLOAD STATUS" is visible within 60 seconds
    Then "Needs attention" is displayed in "UPLOAD STATUS"
    And "2" is displayed in "MEMBERS NEEDING ATTENTION"
    And the item of "ROW ERRORS" with the text "Grace Holloway" contains "Duplicate email in file"
    And the item of "ROW ERRORS" with the text "Peter Lang" contains "Duplicate email in file"

  @groupAdmin
  Scenario: A census file that cannot be read changes nothing
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    And the Excel file "census-draft-{RUN}.xlsx" with the sheet "Data File Template" is created with these rows:
      | First Name | Middle Name | Last Name | Birthdate  | Email Address        | Hire Date  | Sex    | Marital Status | Mobile Phone   | Alternate Phone | Employee ID | Employee SSN | Address 1       | Address 2 | City     | State | Zip Code |
      | Grace      |             | Holloway  | 02-11-1991 | {EMAIL:draft1-{RUN}} | 04-01-2022 | Female | Single         | (912) 555-2404 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
      | Peter      |             | Lang      | 07-23-1983 | {EMAIL:draft2-{RUN}} | 08-15-2019 | Male   | Married        | (912) 555-2405 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
    And the Excel file "not-a-census-{RUN}.xlsx" with the sheet "Budget" is created with these rows:
      | Item  | Cost |
      | Paper | 12   |
      | Ink   | 30   |
    When the browser opens "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Member Census Page"
    And "MEMBERS LISTED" is visible
    And all items of "MEMBER NAMES" are removed by clicking "SELECT ALL MEMBERS", "DELETE SELECTED BUTTON" and "CONFIRM DELETE BUTTON"
    And the Excel file "census-draft-{RUN}.xlsx" is uploaded to "CENSUS FILE INPUT"
    And "UPLOAD STATUS" is visible within 60 seconds
    And "Complete" is displayed in "UPLOAD STATUS"
    And the number of "MEMBER TABLE ROWS" is 2
    And the texts of "MEMBER NAMES" are stored as "group-onboarding.membersBeforeBadFile"
    And the Excel file "not-a-census-{RUN}.xlsx" is uploaded to "CENSUS FILE INPUT"
    Then "read this file" is contained in the text of "PAGE BODY"
    And "missing expected columns" is contained in the text of "PAGE BODY"
    And the texts of "MEMBER NAMES" are the ones stored as "group-onboarding.membersBeforeBadFile"

  # Known bug: re-uploading the same members shows "Needs attention" (emails in use)
  # @groupAdmin @fail
  # Scenario: Uploading the same members again updates them instead of reporting their emails as in use
  #   Upload "census-draft-{RUN}.xlsx" twice; then "Complete" is displayed in "UPLOAD STATUS",
  #   "0" in "MEMBERS NEEDING ATTENTION" and "2" in "SUCCESSFUL MEMBERS"

  # Known bug: members missing from the new file stay on the census
  # @groupAdmin @fail
  # Scenario: Uploading a new census replaces the current one
  #   "Uploading a new file replaces your current census" is contained in the text of "REPLACE WARNING";
  #   upload a file with two other members; then "Displaying 1–2 of 2 results" is contained in the text of "MEMBERS TABLE"

  # No Edit option and no delete confirmation on DEV - to confirm with product team
  @groupAdmin
  Scenario: A census row can be deleted from its Actions menu
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    And the Excel file "census-delete-row-{RUN}.xlsx" with the sheet "Data File Template" is created with these rows:
      | First Name | Middle Name | Last Name | Birthdate  | Email Address         | Hire Date  | Sex    | Marital Status | Mobile Phone   | Alternate Phone | Employee ID | Employee SSN | Address 1       | Address 2 | City     | State | Zip Code |
      | Olivia     |             | Bennett   | 05-14-1988 | {EMAIL:member1-{RUN}} | 03-01-2021 | Female | Single         | (912) 555-2401 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
      | Marcus     |             | Reid      | 09-02-1985 | {EMAIL:member2-{RUN}} | 06-15-2020 | Male   | Married        | (912) 555-2402 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
    When the browser opens "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Member Census Page"
    And "MEMBERS LISTED" is visible
    And all items of "MEMBER NAMES" are removed by clicking "SELECT ALL MEMBERS", "DELETE SELECTED BUTTON" and "CONFIRM DELETE BUTTON"
    And the Excel file "census-delete-row-{RUN}.xlsx" is uploaded to "CENSUS FILE INPUT"
    And "UPLOAD STATUS" is visible within 60 seconds
    And "Complete" is displayed in "UPLOAD STATUS"
    And the number of "MEMBER TABLE ROWS" is 2
    And the text of "FIRST MEMBER NAME" is stored as "group-onboarding.deletedMember"
    And "FIRST MEMBER ACTIONS" is clicked
    And "DELETE MENU ITEM" is clicked
    Then the number of "MEMBER TABLE ROWS" is 1
    And "{data:group-onboarding.deletedMember}" is not contained in the text of "MEMBERS TABLE"
    When the page is refreshed
    Then the number of "MEMBER TABLE ROWS" is 1
    And "{data:group-onboarding.deletedMember}" is not contained in the text of "MEMBERS TABLE"

  @groupAdmin
  Scenario: Complete Setup is refused while the census is empty
    Given "group-onboarding.enrollmentDatesSaved" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Member Census Page"
    And "MEMBERS LISTED" is visible
    And all items of "MEMBER NAMES" are removed by clicking "SELECT ALL MEMBERS", "DELETE SELECTED BUTTON" and "CONFIRM DELETE BUTTON"
    And "NO MEMBERS TEXT" is visible
    And "COMPLETE SETUP BUTTON" is clicked
    And "CONFIRM COMPLETE BUTTON" is clicked
    Then "All steps must be completed before set-up can be finished." is contained in the text of "ERROR MESSAGE"
    And the page URL contains "/employee-census/"
    And "COMPLETE SETUP BUTTON" is visible

  @smoke @groupAdmin
  Scenario: Group Admin builds the census from a valid file
    Given "group-onboarding.gaActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    And the Excel file "census-{RUN}.xlsx" with the sheet "Data File Template" is created with these rows:
      | First Name | Middle Name | Last Name | Birthdate  | Email Address         | Hire Date  | Sex    | Marital Status | Mobile Phone   | Alternate Phone | Employee ID | Employee SSN | Address 1       | Address 2 | City     | State | Zip Code |
      | Olivia     |             | Bennett   | 05-14-1988 | {EMAIL:member1-{RUN}} | 03-01-2021 | Female | Single         | (912) 555-2401 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
      | Marcus     |             | Reid      | 09-02-1985 | {EMAIL:member2-{RUN}} | 06-15-2020 | Male   | Married        | (912) 555-2402 |                 |             |              | 410 Abercorn St |           | Savannah | GA    | 31401    |
    When the browser opens "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Member Census Page"
    And "MEMBERS LISTED" is visible
    And all items of "MEMBER NAMES" are removed by clicking "SELECT ALL MEMBERS", "DELETE SELECTED BUTTON" and "CONFIRM DELETE BUTTON"
    And the Excel file "census-{RUN}.xlsx" is uploaded to "CENSUS FILE INPUT"
    And "UPLOAD STATUS" is visible within 60 seconds
    Then "Complete" is displayed in "UPLOAD STATUS"
    And "2" is displayed in "TOTAL MEMBERS"
    And "2" is displayed in "SUCCESSFUL MEMBERS"
    And "0" is displayed in "MEMBERS NEEDING ATTENTION"
    And the number of "ROW ERRORS" is 0
    And "Displaying 1–2 of 2 results" is contained in the text of "MEMBERS TABLE"
    And the item of "MEMBER ROWS" with the text "Bennett, Olivia" contains "{EMAIL:member1-{RUN}}"
    And the item of "MEMBER ROWS" with the text "Bennett, Olivia" contains "All Members"
    And the item of "MEMBER ROWS" with the text "Reid, Marcus" contains "{EMAIL:member2-{RUN}}"
    And the item of "MEMBER ROWS" with the text "Reid, Marcus" contains "All Members"
    And "{DATE+0}" is stored as "group-onboarding.censusUploadedAt"
    And "true" is stored as "group-onboarding.censusUploaded"

  # ---------- Set-up completion ----------

  @smoke @portalAdmin @groupAdmin
  Scenario: Group Admin completes the Hybrid set-up
    Given "group-onboarding.companyDetailsSaved" was stored earlier in this run
    And "group-onboarding.enrollmentDatesSaved" was stored earlier in this run
    And "group-onboarding.censusUploaded" was stored earlier in this run
    And "group-onboarding.setupCompletedAt" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    # After sign-in the Group Admin lands on the current set-up step
    And the page URL contains "/groups/hybrid/"
    When the browser opens "/groups/hybrid/employee-census/{data:group-onboarding.groupId}"
    And the browser is on the "Hybrid Member Census Page"
    And "COMPLETE SETUP BUTTON" is clicked
    Then "Please Confirm" is contained in the text of "CONFIRM DIALOG"
    And "Invitations will be sent to the members on your census. Do you want to allow the system to send these invitations?" is contained in the text of "CONFIRM DIALOG"
    And "CONFIRM CANCEL BUTTON" is enabled
    And "CONFIRM COMPLETE BUTTON" is enabled
    When "{DATE+0}" is stored as "group-onboarding.setupCompletedAt"
    And "CONFIRM COMPLETE BUTTON" is clicked
    Then "SETUP COMPLETE MESSAGE" is visible within 90 seconds
    And the page URL does not contain "/employee-census/"
    And "true" is stored as "group-onboarding.setupCompleted"
    # The Portal Admin sees the group move on from Pending
    Given the browser is on the "LS Trust Login Page"
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-account/{data:group-onboarding.groupId}"
    And the browser is on the "Group Account Page"
    Then "enrolling" is displayed in "ACCOUNT STATUS"

  # Open enrollment starts on the run day, so the invitations go out at set-up completion
  @employee
  Scenario: Every census member receives the enrollment invitation
    Given "group-onboarding.setupCompleted" was stored earlier in this run
    Then an email with the subject "L&S Trust - It's Time to Enroll!" is received by "{EMAIL:member1-{RUN}}"
    And an email with the subject "L&S Trust - It's Time to Enroll!" is received by "{EMAIL:member2-{RUN}}"

  @employee
  Scenario: The enrollment invitation opens the member sign-up
    Given "group-onboarding.setupCompleted" was stored earlier in this run
    When the link with "/member-onboarding" in the email with the subject "L&S Trust - It's Time to Enroll!" to "{EMAIL:member1-{RUN}}" is opened
    And the browser is on the "Member Sign Up Page"
    Then "GETTING STARTED TITLE" is visible
    And "EMAIL ADDRESS INPUT" is editable
    And "SEND CODE BUTTON" is enabled
    And "SIGN IN BUTTON" is enabled

  @groupAdmin
  Scenario: The Group Admin is told that set-up is complete
    Given "group-onboarding.setupCompleted" was stored earlier in this run
    Then an email with the subject "Your Group Setup Is Complete" is received by "{data:group-onboarding.gaEmail}"

  @portalAdmin
  Scenario: The Portal Admin sees only the Hybrid tabs on the group page
    Given "group-onboarding.setupCompleted" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-account/{data:group-onboarding.groupId}"
    And the browser is on the "Group Account Page"
    Then the items of "PAGE TABS" are, in order:
      | text            |
      | Account Details |
      | Members         |
      | Emails          |
    And "**-***{RUN_DIGITS:4}" is contained in the text of "FEDERAL TAX ID"
    And "5{RUN_DIGITS}" is not contained in the text of "FEDERAL TAX ID"

  # The Group Admin's view of the members is covered in group-account

  # ---------- Set-up started by the Portal Admin ----------

  @portalAdmin
  Scenario: Portal Admin starts the set-up, cannot complete it and hands it to the Group Admin
    Given "group-onboarding.secondGroupId" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/groups/add-account"
    And the browser is on the "Add Group Page"
    And "HYBRID CATEGORY" is checked
    And "Fernandez, Dolan" is typed and chosen in "AGENT SELECT"
    And these values are entered:
      | element                     | value                          |
      | EFFECTIVE DATE INPUT        | {FIRST_OF_MONTH+2}             |
      | GROUP NAME INPUT            | Tybee Physical Therapy {RUN}   |
      | ELIGIBLE MEMBER COUNT INPUT | 3                              |
      | ADDRESS1 INPUT              | 410 Abercorn St                |
    And the key "Tab" is pressed in "ADDRESS1 INPUT"
    And "Savannah" is entered in "CITY INPUT"
    And "Georgia" is typed and chosen in "STATE SELECT"
    And these values are entered:
      | element                      | value                 |
      | ZIP CODE INPUT               | 31401                 |
      | GROUP ADMIN FIRST NAME INPUT | Nina                  |
      | GROUP ADMIN LAST NAME INPUT  | Porter                |
      | GROUP ADMIN TITLE INPUT      | Practice Manager      |
      | GROUP ADMIN EMAIL INPUT      | {EMAIL:gadmin2-{RUN}} |
      | GROUP ADMIN PHONE INPUT      | 9125552391            |
    And the key "Tab" is pressed in "GROUP ADMIN PHONE INPUT"
    And "START GROUP SET UP BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/company-details/"
    And the last part of the page URL is stored as "group-onboarding.secondGroupId"
    And the browser is on the "Hybrid Company Details Page"
    And "GROUP NAME INPUT" has the value "Tybee Physical Therapy {RUN}"
    And each element contains its text:
      | element              | text             |
      | COMPANY DETAILS TAB  | Company Details  |
      | ENROLLMENT DATES TAB | Enrollment Dates |
      | MEMBER CENSUS TAB    | Member Census    |
    When "SAME AS BUSINESS ADDRESS" is checked
    And "Corporation" is typed and chosen in "ORGANIZATION TYPE SELECT"
    And "EIN RADIO" is checked
    And "TIN INPUT" is cleared
    And "7{RUN_DIGITS}" is typed in "TIN INPUT"
    And the key "Tab" is pressed in "TIN INPUT"
    And "NEXT BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/enrollment-dates/{data:group-onboarding.secondGroupId}"
    And the browser is on the "Hybrid Enrollment Dates Page"
    When "{DATE+0}" is entered in "START DATE INPUT"
    And the key "Tab" is pressed in "START DATE INPUT"
    And "{MID_OF_MONTH+1}" is entered in "END DATE INPUT"
    And the key "Tab" is pressed in "END DATE INPUT"
    And "START DATE LABEL" is clicked
    And "NEXT BUTTON" is clicked
    Then the page URL contains "/groups/hybrid/employee-census/{data:group-onboarding.secondGroupId}"
    And the browser is on the "Hybrid Member Census Page"
    And "SAVE AND SEND TO GROUP BUTTON" is enabled
    And "PREVIOUS BUTTON" is enabled
    And "COMPLETE SETUP BUTTON" is not visible
    When "SAVE AND SEND TO GROUP BUTTON" is clicked
    Then "Please Confirm" is contained in the text of "CONFIRM DIALOG"
    And "Invitations will be sent to the members on your census. Do you want to allow the system to send these invitations?" is contained in the text of "CONFIRM DIALOG"
    And "CONFIRM CANCEL BUTTON" is enabled
    And "CONFIRM SAVE AND SEND BUTTON" is enabled
    When "CONFIRM SAVE AND SEND BUTTON" is clicked
    Then "CONFIRM DIALOG" is not visible
    And the page URL does not contain "/employee-census/"
    And an email with the subject "It's Time: Set Up Your Group Account Now" is received by "{EMAIL:gadmin2-{RUN}}"

  # Group created by an agent is covered in e2e-onboarding
