@regression @myUserProfile
Feature: My User Profile - the user menu, the own profile and Change Password
  The Auditor added in Manage Users checks the user menu and their own profile, and changes their password.
  Runs after Manage Users. The Auditor keeps the changed password (LSTRUST_QA_NEW_PASSWORD) after this feature.

  Background:
    Given "manage-users.userReinstated" was stored earlier in this run

  @smoke @auditor
  Scenario: The user menu shows the user's name, email and role with Change Password and Log Out
    Given "manage-users.passwordChanged" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "USER MENU" is clicked
    Then "Elena Brooks" is contained in the text of "USER MENU PANEL"
    And "{data:manage-users.userEmail}" is contained in the text of "USER MENU PANEL"
    And "Auditor" is contained in the text of "USER MENU PANEL"
    And "CHANGE PASSWORD MENU ITEM" is visible
    And "LOG OUT MENU ITEM" is visible
    And a screenshot "user menu" is attached

  @auditor
  Scenario: The own profile shows no user actions
    Given "manage-users.passwordChanged" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "MY USER PROFILE MENU LINK" is clicked until the page URL contains "/view-user/"
    And the browser is on the "View User Page"
    Then "{data:manage-users.userEmail}" is displayed in "EMAIL"
    And "EDIT BUTTON" is not visible
    And "TERMINATE USER BUTTON" is not visible
    And "SET TEMP PASSWORD BUTTON" is not visible
    And "RESEND INVITATION BUTTON" is not visible
    And a screenshot "own profile" is attached

  @auditor
  Scenario: Change Password asks for the current and the new password and lists the requirements
    Given "manage-users.passwordChanged" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "USER MENU" is clicked
    And "CHANGE PASSWORD MENU ITEM" is clicked
    And the browser is on the "Change Password Page"
    Then the page URL contains "/user-profile/change-password"
    And the page shows the text "Update your account password"
    And the page shows the text "Choose a strong password you don't use anywhere else."
    And "CURRENT PASSWORD LABEL" is visible
    And "NEW PASSWORD LABEL" is visible
    And "CONFIRM PASSWORD LABEL" is visible
    And "CURRENT PASSWORD INPUT" has the attribute "type" set to "password"
    And "NEW PASSWORD INPUT" has the attribute "type" set to "password"
    And "CONFIRM PASSWORD INPUT" has the attribute "type" set to "password"
    And "PASSWORD REQUIREMENTS" is visible
    And the page shows these texts:
      | text                         |
      | At least 8 characters        |
      | Contains an uppercase letter |
      | Contains a number            |
      | Contains a special character |
    And "CANCEL BUTTON" is enabled
    And "SAVE BUTTON" is disabled
    And a screenshot "change password" is attached

  @auditor
  Scenario: The requirements and the strength follow the new password as it is typed
    Given "manage-users.passwordChanged" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "USER MENU" is clicked
    And "CHANGE PASSWORD MENU ITEM" is clicked
    And the browser is on the "Change Password Page"
    And "abcdefgh" is entered in "NEW PASSWORD INPUT"
    Then "LENGTH RULE UNMET" is not visible
    And "UPPERCASE RULE UNMET" is visible
    And "NUMBER RULE UNMET" is visible
    And "SPECIAL CHARACTER RULE UNMET" is visible
    And "Weak" is displayed in "STRENGTH"
    When "Abcdefgh1" is entered in "NEW PASSWORD INPUT"
    Then "LENGTH RULE UNMET" is not visible
    And "UPPERCASE RULE UNMET" is not visible
    And "NUMBER RULE UNMET" is not visible
    And "SPECIAL CHARACTER RULE UNMET" is visible
    And "Medium" is displayed in "STRENGTH"
    When "Abcdefg1!" is entered in "NEW PASSWORD INPUT"
    Then "LENGTH RULE UNMET" is not visible
    And "UPPERCASE RULE UNMET" is not visible
    And "NUMBER RULE UNMET" is not visible
    And "SPECIAL CHARACTER RULE UNMET" is not visible
    And "Strong" is displayed in "STRENGTH"

  @auditor
  Scenario: A confirmation that does not match the new password is refused
    Given "manage-users.passwordChanged" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "USER MENU" is clicked
    And "CHANGE PASSWORD MENU ITEM" is clicked
    And the browser is on the "Change Password Page"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "CURRENT PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_NEW_PASSWORD" is entered in "NEW PASSWORD INPUT"
    And "Different-Confirm1!" is entered in "CONFIRM PASSWORD INPUT"
    And the key "Tab" is pressed in "CONFIRM PASSWORD INPUT"
    Then "Passwords must match" is displayed in "CONFIRM PASSWORD ERROR"
    And "SAVE BUTTON" is disabled

  @auditor
  Scenario: A wrong current password is refused and the password stays the same
    Given "manage-users.passwordChanged" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "USER MENU" is clicked
    And "CHANGE PASSWORD MENU ITEM" is clicked
    And the browser is on the "Change Password Page"
    And "Wrong-Current1!" is entered in "CURRENT PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_NEW_PASSWORD" is entered in "NEW PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_NEW_PASSWORD" is entered in "CONFIRM PASSWORD INPUT"
    And "SAVE BUTTON" is clicked
    Then "Incorrect username or password." is displayed in "PAGE MESSAGE TEXT"
    And the page URL contains "/user-profile/change-password"
    And "NEW PASSWORD INPUT" is visible

  @auditor
  Scenario: Leaving Change Password with typed values asks to confirm
    Given "manage-users.passwordChanged" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "USER MENU" is clicked
    And "CHANGE PASSWORD MENU ITEM" is clicked
    And the browser is on the "Change Password Page"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "CURRENT PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_NEW_PASSWORD" is entered in "NEW PASSWORD INPUT"
    And "CANCEL BUTTON" is clicked
    Then "If you leave now, you will lose your unsaved changes. Are you sure you wish to continue?" is contained in the text of "WARNING DIALOG"
    And "WARNING CANCEL BUTTON" is enabled
    And "WARNING YES BUTTON" is enabled
    When "WARNING CANCEL BUTTON" is clicked
    Then "WARNING DIALOG" is not visible
    And the page URL contains "/user-profile/change-password"
    And "NEW PASSWORD INPUT" is visible

  @smoke @auditor
  Scenario: The Auditor changes the password and signs in only with the new one
    Given "manage-users.passwordChanged" has not been stored yet in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "USER MENU" is clicked
    And "CHANGE PASSWORD MENU ITEM" is clicked
    And the browser is on the "Change Password Page"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "CURRENT PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_NEW_PASSWORD" is entered in "NEW PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_NEW_PASSWORD" is entered in "CONFIRM PASSWORD INPUT"
    And "SAVE BUTTON" is clicked
    Then the page URL does not contain "/user-profile/change-password"
    And "PAGE MESSAGE TEXT" is not visible
    And "true" is stored as "manage-users.passwordChanged"
    And a screenshot "password changed" is attached
    # The old password no longer works
    When the saved browser sessions are cleared
    And the browser is on the "Portal Shell"
    And "USER MENU" is clicked
    And "LOG OUT MENU ITEM" is clicked
    And the browser opens "/login"
    And the browser is on the "LS Trust Login Page"
    And "{data:manage-users.userEmail}" is entered in "EMAIL INPUT"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "PASSWORD INPUT"
    And "SIGN IN BUTTON" is clicked
    Then "SIGN IN ERROR" is visible within 60 seconds
    And the page URL contains "/login"
    And "SIGNED IN MARKER" is not visible
    # The new password works
    When "{data:manage-users.userEmail}" signs in at "/login" with the password from "LSTRUST_QA_NEW_PASSWORD"
    And the browser is on the "Portal Shell"
    Then "Auditor" is displayed in "USER ROLE"
