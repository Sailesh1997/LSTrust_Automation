@regression @manageUsers
Feature: Manage Users - Portal Admin adds and manages portal users
  Portal Admin adds an Auditor, the user activates the account, then the Portal Admin edits, terminates and reinstates the user.
  The user is an Auditor so the tests do not create Portal Admins.
  My User Profile runs next and uses this Auditor.

  # ---------- Add User form ----------

  @smoke @portalAdmin
  Scenario: Add User shows every field and the six user roles
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users/add-user"
    And the browser is on the "Add User Page"
    Then "FIRST NAME INPUT" is visible within 90 seconds
    And "First Name" is contained in the text of "FIRST NAME LABEL"
    And "FIRST NAME REQUIRED" is visible
    And "Middle Name" is contained in the text of "MIDDLE NAME LABEL"
    And "MIDDLE NAME REQUIRED" is not visible
    And "Last Name" is contained in the text of "LAST NAME LABEL"
    And "LAST NAME REQUIRED" is visible
    And "Telephone" is contained in the text of "TELEPHONE LABEL"
    And "TELEPHONE REQUIRED" is not visible
    And "Mobile Phone" is contained in the text of "MOBILE PHONE LABEL"
    And "MOBILE PHONE REQUIRED" is not visible
    And "Email Address" is contained in the text of "EMAIL LABEL"
    And "EMAIL REQUIRED" is visible
    And "Title" is contained in the text of "TITLE LABEL"
    And "TITLE REQUIRED" is not visible
    And "User Role" is contained in the text of "USER ROLE LABEL"
    And "USER ROLE REQUIRED" is visible
    And "SAVE BUTTON" is enabled
    And "CANCEL BUTTON" is enabled
    When "USER ROLE SELECT" is clicked
    Then the items of "USER ROLE OPTIONS" are, in order:
      | text          |
      | Portal Admin  |
      | Auditor       |
      | Enroller      |
      | Premium Admin |
      | Program Admin |
      | Program Rep   |
    And a screenshot "add user form" is attached

  @portalAdmin
  Scenario: Add User cannot be saved with the required fields empty
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users/add-user"
    And the browser is on the "Add User Page"
    And "FIRST NAME INPUT" is visible within 90 seconds
    And "SAVE BUTTON" is clicked
    Then "Required" is displayed in "FIRST NAME ERROR"
    And "Required" is displayed in "LAST NAME ERROR"
    And "Required" is displayed in "EMAIL ERROR"
    And "Required" is displayed in "USER ROLE ERROR"
    And the page URL contains "/manage-users/add-user"
    And "FIRST NAME INPUT" is visible

  @portalAdmin
  Scenario Outline: Add User refuses "<value>" in <field>
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users/add-user"
    And the browser is on the "Add User Page"
    And "FIRST NAME INPUT" is visible within 90 seconds
    And "<value>" is entered in "<input>"
    And the key "Tab" is pressed in "<input>"
    And "SAVE BUTTON" is clicked
    Then "<message>" is displayed in "<error>"
    And the page URL contains "/manage-users/add-user"

    Examples:
      | field         | input              | error              | value         | message              |
      | Email Address | EMAIL INPUT        | EMAIL ERROR        | elena.brooks@ | Invalid email        |
      | Email Address | EMAIL INPUT        | EMAIL ERROR        | elena.brooks  | Invalid email        |
      | Telephone     | TELEPHONE INPUT    | TELEPHONE ERROR    | 12345         | Invalid phone number |
      | Mobile Phone  | MOBILE PHONE INPUT | MOBILE PHONE ERROR | 12345         | Invalid phone number |

  @portalAdmin
  Scenario: A phone number is shown formatted as it is typed
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users/add-user"
    And the browser is on the "Add User Page"
    And "FIRST NAME INPUT" is visible within 90 seconds
    And "9125552470" is entered in "TELEPHONE INPUT"
    And the key "Tab" is pressed in "TELEPHONE INPUT"
    Then "TELEPHONE INPUT" has the value "(912) 555-2470"

  @portalAdmin
  Scenario: An email address that already belongs to a portal user is refused
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users/add-user"
    And the browser is on the "Add User Page"
    And "FIRST NAME INPUT" is visible within 90 seconds
    And these values are entered:
      | element           | value                   |
      | FIRST NAME INPUT  | Elena                   |
      | LAST NAME INPUT   | Brooks                  |
      | EMAIL INPUT       | {ENV:PORTAL_ADMIN_EMAIL} |
    And "Auditor" is typed and chosen in "USER ROLE SELECT"
    And "SAVE BUTTON" is clicked
    Then the page shows the text "A user with this email address already exists"
    And the page URL contains "/manage-users/add-user"

  # Known bug: the duplicate email also shows the technical error "Cannot return null for non-nullable type: 'ID' within parent 'Mutation' (/addNewUser)"
  # @portalAdmin @fail
  # Scenario: A duplicate email shows no technical error
  #   (same steps as above)
  #   Then "non-nullable" is not contained in the text of "PAGE MESSAGE TEXT"

  @portalAdmin
  Scenario: Cancel on an empty Add User leaves without asking
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users/add-user"
    And the browser is on the "Add User Page"
    And "FIRST NAME INPUT" is visible within 90 seconds
    And "CANCEL BUTTON" is clicked
    Then the page URL does not contain "/add-user"
    And "WARNING DIALOG" is not visible

  @portalAdmin
  Scenario: Cancel with entered data warns about unsaved changes and Cancel keeps the data
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users/add-user"
    And the browser is on the "Add User Page"
    And "FIRST NAME INPUT" is visible within 90 seconds
    And these values are entered:
      | element          | value             |
      | FIRST NAME INPUT | Elena             |
      | LAST NAME INPUT  | Brooks            |
      | EMAIL INPUT      | {EMAIL:user{RUN}} |
    And "CANCEL BUTTON" is clicked
    Then "Warning" is contained in the text of "WARNING DIALOG"
    And "If you leave now, you will lose your unsaved changes. Are you sure you wish to continue?" is contained in the text of "WARNING DIALOG"
    And "WARNING CANCEL BUTTON" is enabled
    And "WARNING YES BUTTON" is enabled
    And a screenshot "unsaved changes warning" is attached
    When "WARNING CANCEL BUTTON" is clicked
    Then "WARNING DIALOG" is not visible
    And the page URL contains "/manage-users/add-user"
    And "FIRST NAME INPUT" has the value "Elena"
    And "EMAIL INPUT" has the value "{EMAIL:user{RUN}}"

  @portalAdmin
  Scenario: Yes on the unsaved changes warning leaves Add User without adding the user
    Given "manage-users.userAdded" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users/add-user"
    And the browser is on the "Add User Page"
    And "FIRST NAME INPUT" is visible within 90 seconds
    And these values are entered:
      | element          | value             |
      | FIRST NAME INPUT | Elena             |
      | LAST NAME INPUT  | Brooks            |
      | EMAIL INPUT      | {EMAIL:user{RUN}} |
    And "CANCEL BUTTON" is clicked
    And "WARNING YES BUTTON" is clicked
    Then the page URL does not contain "/add-user"
    When the browser opens "/manage-users"
    And the browser is on the "Manage Users Page"
    And "RESULTS COUNT" is visible within 60 seconds
    And "FILTERS BUTTON" is clicked until "EMAIL FILTER" is visible
    And "{EMAIL:user{RUN}}" is entered in "EMAIL FILTER"
    And the key "Enter" is pressed in "EMAIL FILTER"
    Then the number of "USER ROWS" is 0

  # ---------- Adding the user ----------

  @smoke @portalAdmin
  Scenario: Portal Admin adds an Auditor and the user is invited
    Given "manage-users.userAdded" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users/add-user"
    And the browser is on the "Add User Page"
    And "FIRST NAME INPUT" is visible within 90 seconds
    And these values are entered:
      | element            | value              |
      | FIRST NAME INPUT   | Elena              |
      | MIDDLE NAME INPUT  | Rose               |
      | LAST NAME INPUT    | Brooks             |
      | TELEPHONE INPUT    | 9125552470         |
      | MOBILE PHONE INPUT | 9125552472         |
      | EMAIL INPUT        | {EMAIL:user{RUN}}  |
      | TITLE INPUT        | Operations Analyst |
    And "Auditor" is typed and chosen in "USER ROLE SELECT"
    Then "USER ROLE VALUE" has the value "auditor"
    When "SAVE BUTTON" is clicked
    Then the page URL does not contain "/add-user"
    And "{EMAIL:user{RUN}}" is stored as "manage-users.userEmail"
    And "true" is stored as "manage-users.userAdded"
    And a new email with the subject "Welcome!" is received by "{EMAIL:user{RUN}}"
    # The user id is needed to open the user later
    When the browser opens "/manage-users"
    And the browser is on the "Manage Users Page"
    And "RESULTS COUNT" is visible within 60 seconds
    And "FILTERS BUTTON" is clicked until "EMAIL FILTER" is visible
    And "{EMAIL:user{RUN}}" is entered in "EMAIL FILTER"
    And the key "Enter" is pressed in "EMAIL FILTER"
    And the number of "USER ROWS" is 1
    And "USER NAME LINKS" is clicked until the page URL contains "/view-user/"
    And the last part of the page URL is stored as "manage-users.userId"

  @portalAdmin
  Scenario: The new user is listed as Invited with the role Auditor
    Given "manage-users.userId" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users"
    And the browser is on the "Manage Users Page"
    And "RESULTS COUNT" is visible within 60 seconds
    And "FILTERS BUTTON" is clicked until "EMAIL FILTER" is visible
    And "{data:manage-users.userEmail}" is entered in "EMAIL FILTER"
    And the key "Enter" is pressed in "EMAIL FILTER"
    Then the number of "USER ROWS" is 1
    And item 1 of "USER ROWS" contains "Elena Rose Brooks"
    And item 1 of "USER ROWS" contains "{data:manage-users.userEmail}"
    And item 1 of "USER ROWS" contains "Auditor"
    And item 1 of "USER ROWS" contains "nvited"
    And a screenshot "user listed invited" is attached

  @portalAdmin
  Scenario: The new user is found by last name and email address
    Given "manage-users.userId" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users"
    And the browser is on the "Manage Users Page"
    And "RESULTS COUNT" is visible within 60 seconds
    And "FILTERS BUTTON" is clicked until "EMAIL FILTER" is visible
    And "Brooks" is entered in "NAME FILTER"
    And "{data:manage-users.userEmail}" is entered in "EMAIL FILTER"
    And the key "Enter" is pressed in "EMAIL FILTER"
    Then the item of "USER ROWS" with the text "{data:manage-users.userEmail}" contains "Brooks"

  @portalAdmin
  Scenario: The new user is found by role and status
    Given "manage-users.userId" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users"
    And the browser is on the "Manage Users Page"
    And "RESULTS COUNT" is visible within 60 seconds
    And "FILTERS BUTTON" is clicked until "ROLE FILTER" is visible
    And "ROLE FILTER" is clicked
    And the item "Auditor" is clicked in the list "FILTER OPTIONS"
    And "STATUS FILTER" is clicked
    And the item "Invited" is clicked in the list "FILTER OPTIONS"
    Then every item of "USER ROWS" contains "Auditor"
    And every item of "USER ROWS" contains "nvited"
    And a screenshot "users by role and status" is attached

  # Known bug: the User Name filter finds nothing for a full name ("Elena Brooks"), only for one word
  # @portalAdmin @fail
  # Scenario: The new user is found by the full name
  #   (same as the last name scenario with "Elena Brooks" in NAME FILTER)

  @portalAdmin
  Scenario: Clear All removes the filters
    Given "manage-users.userId" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users"
    And the browser is on the "Manage Users Page"
    And "RESULTS COUNT" is visible within 60 seconds
    And "FILTERS BUTTON" is clicked until "EMAIL FILTER" is visible
    And "{data:manage-users.userEmail}" is entered in "EMAIL FILTER"
    And the key "Enter" is pressed in "EMAIL FILTER"
    And the number of "USER ROWS" is 1
    And "CLEAR ALL BUTTON" is clicked
    Then the number of "USER ROWS" is more than 1

  @portalAdmin
  Scenario: View User shows the details of the invited user
    Given "manage-users.userId" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    Then "EDIT BUTTON" is visible within 60 seconds
    And "Elena Rose Brooks" is displayed in "FULL NAME"
    And "Auditor" is displayed in "ROLE"
    And "nvited" is contained in the text of "STATUS"
    And "{data:manage-users.userEmail}" is displayed in "EMAIL"
    And "(912) 555-2470" is displayed in "PHONE"
    And "(912) 555-2472" is displayed in "MOBILE PHONE"
    And "Operations Analyst" is displayed in "JOB TITLE"
    And "EDIT BUTTON" is enabled
    And "TERMINATE USER BUTTON" is enabled
    And "RESEND INVITATION BUTTON" is enabled
    And "SET TEMP PASSWORD BUTTON" is disabled
    And a screenshot "view user" is attached

  @portalAdmin
  Scenario: Resend Invitation sends the new user another Welcome email
    Given "manage-users.userId" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    And "RESEND INVITATION BUTTON" is visible within 60 seconds
    And "RESEND INVITATION BUTTON" is clicked
    Then a new email with the subject "Welcome!" is received by "{data:manage-users.userEmail}"

  # ---------- Activation and access ----------

  @auditor
  Scenario: The new user activates the account from the invitation
    Given "manage-users.userId" was stored earlier in this run
    And "manage-users.userActivated" has not been stored yet in this run
    When the link with "/onboarding-invitation?" in the email with the subject "Welcome!" to "{data:manage-users.userEmail}" is opened
    And the browser is on the "Account Activation Page"
    And "SEND CODE BUTTON" is clicked
    And the page URL contains "/verification-code"
    And the code emailed to "{data:manage-users.userEmail}" is entered in "CODE BOXES"
    And "VERIFY CODE BUTTON" is clicked
    Then the page URL contains "/change-password"
    When the environment variable "LSTRUST_QA_PASSWORD" is entered in "NEW PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "CONFIRM PASSWORD INPUT"
    And "PASSWORD SUBMIT BUTTON" is clicked
    Then the page URL contains "/admin/generic-dashboard"
    And "true" is stored as "manage-users.userActivated"
    And the browser is on the "Portal Shell"
    And "USER MENU" is visible
    And a screenshot "auditor dashboard" is attached

  @smoke @auditor
  Scenario: The Auditor sees only the Auditor areas of the portal
    Given "manage-users.userActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    Then "Auditor" is displayed in "USER ROLE"
    And the items of "MENU LINKS" are, in order:
      | text            |
      | Dashboard       |
      | Groups          |
      | Consumers       |
      | Billing         |
      | Commissions     |
      | My User Profile |
      | Contact Us      |
    When "GROUPS MENU LINK" is clicked until the page URL contains "/groups/manage-accounts"
    Then "Manage Groups" is contained in the text of "HEADER"
    When "CONSUMERS MENU LINK" is clicked until the page URL contains "/individual/manage-individual-accounts"
    Then "Manage Consumers" is contained in the text of "HEADER"
    When "BILLING MENU LINK" is clicked until the page URL contains "/admin/billing"
    Then "Billing" is contained in the text of "HEADER"
    When "CONTACT US MENU LINK" is clicked until the page URL contains "/contact-us"
    Then "Contact Us" is contained in the text of "HEADER"

  @auditor
  Scenario Outline: The Auditor cannot open <area> from its address
    Given "manage-users.userActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    When the browser opens "<path>"
    And the test waits 3 seconds for "the page to render"
    And the browser is on the "Admin Only Areas"
    Then "<marker>" is not visible

    Examples:
      | area      | path                       | marker                 |
      | Users     | /manage-users              | ADD USER BUTTON        |
      | Add User  | /manage-users/add-user     | ADD USER EMAIL INPUT   |
      | Producers | /admin/producers           | ADD AGENT BUTTON       |
      | Providers | /provider/manage-providers | ADD PROVIDER BUTTON    |
      | Proposals | /proposals                 | CREATE PROPOSAL BUTTON |



  @auditor
  Scenario: The Auditor's profile shows the details entered by the Portal Admin
    Given "manage-users.userActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "MY USER PROFILE MENU LINK" is clicked until the page URL contains "/view-user/"
    And the browser is on the "User Profile Page"
    Then "Brooks" is contained in the text of "FULL NAME"
    And "Elena" is contained in the text of "FULL NAME"
    And "Auditor" is displayed in "ROLE"
    And "ctive" is contained in the text of "STATUS"
    And "{data:manage-users.userEmail}" is displayed in "EMAIL"
    And "Operations Analyst" is contained in the text of "JOB TITLE"
    And a screenshot "auditor profile" is attached

  @portalAdmin
  Scenario: The Portal Admin sees the activated user as Active
    Given "manage-users.userActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    Then "EDIT BUTTON" is visible within 60 seconds
    And "ctive" is contained in the text of "STATUS"
    And "ctive" is contained in the text of "HEADER STATUS"
    And "RESEND INVITATION BUTTON" is disabled
    And "SET TEMP PASSWORD BUTTON" is enabled

  # ---------- Edit ----------

  @portalAdmin
  Scenario: Edit User keeps the email address and the role locked
    Given "manage-users.userId" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    And "EDIT BUTTON" is clicked until the page URL contains "/view-user/edit/"
    And the browser is on the "Edit User Page"
    Then "FIRST NAME INPUT" has the value "Elena"
    And "LAST NAME INPUT" has the value "Brooks"
    And "TELEPHONE INPUT" has the value "(912) 555-2470"
    And "EMAIL INPUT" has the value "{data:manage-users.userEmail}"
    And "Operations Analyst" is contained in the value of "TITLE INPUT"
    And "EMAIL INPUT" is disabled
    And "USER ROLE VALUE" is disabled
    And a screenshot "edit user" is attached

  @portalAdmin
  Scenario: Edit User cannot be saved without a first name
    Given "manage-users.userId" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    And "EDIT BUTTON" is clicked until the page URL contains "/view-user/edit/"
    And the browser is on the "Edit User Page"
    And "FIRST NAME INPUT" has the value "Elena"
    And "" is entered in "FIRST NAME INPUT"
    And the key "Tab" is pressed in "FIRST NAME INPUT"
    Then "Required" is displayed in "FIRST NAME ERROR"
    And "SAVE BUTTON" is disabled

  @portalAdmin
  Scenario: The Portal Admin changes the title and mobile phone of the user
    Given "manage-users.userId" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    And "EDIT BUTTON" is clicked until the page URL contains "/view-user/edit/"
    And the browser is on the "Edit User Page"
    And "FIRST NAME INPUT" has the value "Elena"
    And "Senior Operations Analyst" is entered in "TITLE INPUT"
    And "9125552471" is entered in "MOBILE PHONE INPUT"
    And "SAVE BUTTON" is clicked
    Then the page URL does not contain "/view-user/edit/"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    Then "Senior Operations Analyst" is displayed in "JOB TITLE"
    And "(912) 555-2471" is displayed in "MOBILE PHONE"
    And a screenshot "user edited" is attached

  # ---------- Terminate and reinstate ----------

  @portalAdmin
  Scenario: Terminate User asks for the date, the reason and an optional document
    Given "manage-users.userActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    And "TERMINATE USER BUTTON" is clicked until the page URL contains "/view-user/terminate/"
    And the browser is on the "User Access Page"
    Then "TERMINATION REASON INPUT" is visible
    And "TERMINATION DATE" has the value "{DATE+0}"
    And "TERMINATION REASON REQUIRED" is visible
    And "BROWSE FILE BUTTON" is visible
    And "SUPPORTED FILE TYPES" is visible
    And "CANCEL BUTTON" is enabled
    And "TERMINATE USER BUTTON" is enabled
    And a screenshot "terminate user" is attached

  @portalAdmin
  Scenario: Terminating asks for confirmation and Cancel keeps the user active
    Given "manage-users.userActivated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    And "TERMINATE USER BUTTON" is clicked until the page URL contains "/view-user/terminate/"
    And the browser is on the "User Access Page"
    And "Left the company for another role" is entered in "TERMINATION REASON INPUT"
    And "TERMINATE USER BUTTON" is clicked
    Then "Are you sure you want to terminate this User's portal access?" is contained in the text of "CONFIRM DIALOG"
    And "CONFIRM CANCEL BUTTON" is enabled
    And "CONFIRM YES BUTTON" is enabled
    When "CONFIRM CANCEL BUTTON" is clicked
    Then "CONFIRM DIALOG" is not visible
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    Then "EDIT BUTTON" is visible within 60 seconds
    And "ctive" is contained in the text of "STATUS"
    And "nactive" is not contained in the text of "STATUS"

  # Known bug: with the reason empty, Yes leaves the confirmation open over the page and "Required" is shown behind it
  # @portalAdmin @fail
  # Scenario: Terminating without a reason shows Required and closes the confirmation
  #   (Terminate User, then TERMINATE USER BUTTON and CONFIRM YES BUTTON with no reason)
  #   Then "CONFIRM DIALOG" is not visible

  @smoke @portalAdmin
  Scenario: The Portal Admin terminates the user and the user becomes Inactive
    Given "manage-users.userActivated" was stored earlier in this run
    And "manage-users.userTerminated" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    And "TERMINATE USER BUTTON" is clicked until the page URL contains "/view-user/terminate/"
    And the browser is on the "User Access Page"
    And "Left the company for another role" is entered in "TERMINATION REASON INPUT"
    And "TERMINATE USER BUTTON" is clicked
    And "CONFIRM YES BUTTON" is clicked
    Then the page URL does not contain "/terminate/"
    And "true" is stored as "manage-users.userTerminated"
    And the saved browser sessions are cleared
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    Then "nactive" is contained in the text of "STATUS"
    And "nactive" is contained in the text of "HEADER STATUS"
    And "REINSTATE USER BUTTON" is enabled
    And "SET TEMP PASSWORD BUTTON" is disabled
    And "RESEND INVITATION BUTTON" is disabled
    And a screenshot "user inactive" is attached

  @portalAdmin
  Scenario: The terminated user is listed as Inactive
    Given "manage-users.userTerminated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/manage-users"
    And the browser is on the "Manage Users Page"
    And "RESULTS COUNT" is visible within 60 seconds
    And "FILTERS BUTTON" is clicked until "EMAIL FILTER" is visible
    And "{data:manage-users.userEmail}" is entered in "EMAIL FILTER"
    And the key "Enter" is pressed in "EMAIL FILTER"
    Then the number of "USER ROWS" is 1
    And item 1 of "USER ROWS" contains "Auditor"
    And item 1 of "USER ROWS" contains "nactive"

  @auditor
  Scenario: The terminated user cannot sign in
    Given "manage-users.userTerminated" was stored earlier in this run
    And the browser opens "/login"
    And the browser is on the "LS Trust Login Page"
    When "{data:manage-users.userEmail}" is entered in "EMAIL INPUT"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "PASSWORD INPUT"
    And "SIGN IN BUTTON" is clicked
    Then "We are unable to locate your user account. If you continue to receive this message, please contact Customer Support at support@lstrust.com." is displayed in "SIGN IN ERROR"
    And the page URL contains "/login"
    And "SIGNED IN MARKER" is not visible

  @portalAdmin
  Scenario: Reinstate User asks for the date and the reason
    Given "manage-users.userTerminated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    And "REINSTATE USER BUTTON" is clicked until the page URL contains "/view-user/reinstate-user/"
    And the browser is on the "User Access Page"
    Then "REINSTATEMENT REASON INPUT" is visible
    And "REINSTATEMENT DATE" has the value "{DATE+0}"
    And "CANCEL BUTTON" is enabled
    And "REINSTATE USER BUTTON" is enabled
    And a screenshot "reinstate user" is attached

  @portalAdmin
  Scenario: The Portal Admin reinstates the user and the user becomes Active
    Given "manage-users.userTerminated" was stored earlier in this run
    And "manage-users.userReinstated" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    And "REINSTATE USER BUTTON" is clicked until the page URL contains "/view-user/reinstate-user/"
    And the browser is on the "User Access Page"
    And "Rehired into the operations team" is entered in "REINSTATEMENT REASON INPUT"
    And "REINSTATE USER BUTTON" is clicked
    Then "Are you sure you want to reinstate this User" is contained in the text of "CONFIRM DIALOG"
    When "CONFIRM YES BUTTON" is clicked
    Then the page URL does not contain "/reinstate-user/"
    And "true" is stored as "manage-users.userReinstated"
    When the browser opens "/view-user/{data:manage-users.userId}"
    And the browser is on the "View User Page"
    Then "EDIT BUTTON" is visible within 60 seconds
    And "ctive" is contained in the text of "STATUS"
    And "nactive" is not contained in the text of "STATUS"
    And "TERMINATE USER BUTTON" is enabled

  @auditor
  Scenario: The reinstated user can sign in again
    Given "manage-users.userReinstated" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    Then "Auditor" is displayed in "USER ROLE"
