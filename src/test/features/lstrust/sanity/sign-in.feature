@regression @signIn
Feature: Sign-in and password reset
  The sign-in page, pages opened without signing in, and Forgot Password with the emailed reset code.
  Runs after Sanity. The agent of Producer Onboarding resets the password to the same one, so later runs still sign in.

  # ---------- Sign-in page ----------

  @smoke @visitor
  Scenario: The sign-in page shows the fields, Forgot Password and the legal links
    Given the browser opens "/login"
    And the browser is on the "LS Trust Login Page"
    Then the page shows the text "Sign In to Your Account"
    And the page shows the text "Welcome back! Access your policies and claims."
    And "EMAIL INPUT" is editable
    And "PASSWORD INPUT" has the attribute "type" set to "password"
    And "FORGOT PASSWORD LINK" has the attribute "href" set to "/forgot-password"
    And "SIGN IN BUTTON" is enabled
    And "TERMS LINK" has the attribute "href" set to "https://www.lstrust.com/terms"
    And "PRIVACY POLICY LINK" has the attribute "href" set to "https://www.lstrust.com/privacy"
    And a screenshot "sign-in page" is attached

  @visitor
  Scenario: The password can be shown and hidden while typing
    Given the browser opens "/login"
    And the browser is on the "LS Trust Login Page"
    When "Visible-Check1" is entered in "PASSWORD INPUT"
    Then "PASSWORD INPUT" has the attribute "type" set to "password"
    When "PASSWORD EYE BUTTON" is clicked
    Then "PASSWORD INPUT" has the attribute "type" set to "text"
    When "PASSWORD EYE BUTTON" is clicked
    Then "PASSWORD INPUT" has the attribute "type" set to "password"

  @principalAgent
  Scenario: A wrong password for an existing user is refused
    Given "producer-onboarding.agentActivated" was stored earlier in this run
    And the browser opens "/login"
    And the browser is on the "LS Trust Login Page"
    When "{data:producer-onboarding.agentEmail}" is entered in "EMAIL INPUT"
    And "Wrong-{RUN}" is entered in "PASSWORD INPUT"
    And "SIGN IN BUTTON" is clicked
    Then "Incorrect username or password." is displayed in "SIGN IN ERROR"
    And the page URL contains "/login"
    And "SIGN IN BUTTON" is visible

  @visitor
  Scenario: A portal page opened without signing in asks to sign in
    Given the browser opens "/manage-users"
    And the browser is on the "LS Trust Login Page"
    Then the page URL contains "/login?redirect=/manage-users"
    And "SIGN IN BUTTON" is visible

  # Known bug: after sign-in the portal opens the dashboard instead of the page in "redirect"
  # @portalAdmin @fail
  # Scenario: The page opened before sign-in opens after sign-in
  #   Given the browser opens "/manage-users"
  #   And the browser is on the "LS Trust Login Page"
  #   When "{ENV:PORTAL_ADMIN_EMAIL}" is entered in "EMAIL INPUT"
  #   And the environment variable "PORTAL_ADMIN_PASSWORD" is entered in "PASSWORD INPUT"
  #   And "SIGN IN BUTTON" is clicked
  #   Then "SIGNED IN MARKER" is visible within 60 seconds
  #   And the page URL contains "/manage-users"

  # ---------- Forgot Password ----------

  @visitor
  Scenario: Forgot Password asks for the email address and checks it
    Given the browser opens "/login"
    And the browser is on the "LS Trust Login Page"
    When "FORGOT PASSWORD LINK" is clicked
    And the browser is on the "Forgot Password Page"
    Then the page URL contains "/forgot-password"
    And the page shows the text "Enter the email address associated with your account and we'll send you a temporary code"
    And "BACK BUTTON" is enabled
    And "SEND RESET CODE BUTTON" is enabled
    And "SIGN IN BUTTON" is enabled
    When "SEND RESET CODE BUTTON" is clicked
    Then "Required" is displayed in "EMAIL ERROR"
    When "not-an-email" is entered in "EMAIL INPUT"
    And "SEND RESET CODE BUTTON" is clicked
    Then "Invalid email" is displayed in "EMAIL ERROR"
    When "SIGN IN BUTTON" is clicked
    And the browser is on the "LS Trust Login Page"
    Then "EMAIL INPUT" is visible
    And the page URL contains "/login"

  # Known bug (24-Dec): an email address without an account now gets "We are unable to locate an account with that email address."
  # That tells anyone which email addresses have an account. It went to the same reset code page on 19-Dec.
  # @visitor @fail
  # Scenario: An email address without an account gets the same reset code page
  #   Given the browser opens "/forgot-password"
  #   And the browser is on the "Forgot Password Page"
  #   When "nobody-{RUN}@example.com" is entered in "EMAIL INPUT"
  #   And "SEND RESET CODE BUTTON" is clicked
  #   Then the page URL contains "/verification-code"

  @principalAgent
  Scenario: A wrong reset code is refused when the new password is set
    Given "producer-onboarding.agentActivated" was stored earlier in this run
    And the browser opens "/forgot-password"
    And the browser is on the "Forgot Password Page"
    When "{data:producer-onboarding.agentEmail}" is entered in "EMAIL INPUT"
    And "SEND RESET CODE BUTTON" is clicked
    Then the page URL contains "/verification-code"
    And the page shows the text "Enter Reset Code"
    And "We sent a temporary 6-digit code to {data:producer-onboarding.agentEmail}. This code expires in 10 minutes." is contained in the text of "CODE PAGE TEXT"
    And the number of "CODE BOXES" is 6
    And "VERIFY CODE BUTTON" is visible
    And "RESEND CODE TEXT" is visible
    And "RESEND COUNTDOWN" is visible
    And "BACK TO SIGN IN BUTTON" is enabled
    And a screenshot "reset code page" is attached
    When the code "123456" is entered in "CODE BOXES"
    And "VERIFY CODE BUTTON" is clicked
    Then the page URL contains "/password-reset"
    And the page shows the text "Reset Your Password"
    And "NEW PASSWORD INPUT" has the attribute "type" set to "password"
    And "CONFIRM PASSWORD INPUT" has the attribute "type" set to "password"
    And the page shows these texts:
      | text                                              |
      | At least 8 characters                             |
      | Contains an uppercase letter                      |
      | Contains a number                                 |
      | Contains a special character                      |
      | You will be redirected to sign in after resetting |
    When the environment variable "LSTRUST_QA_PASSWORD" is entered in "NEW PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "CONFIRM PASSWORD INPUT"
    And "RESET PASSWORD BUTTON" is clicked
    Then the page shows the text "Invalid verification code provided, please try again."

  # The new password is the same as before, so the agent can still sign in later
  @smoke @principalAgent
  Scenario: The agent resets the password with the emailed code and signs in
    Given "producer-onboarding.agentActivated" was stored earlier in this run
    And the browser opens "/forgot-password"
    And the browser is on the "Forgot Password Page"
    When "{data:producer-onboarding.agentEmail}" is entered in "EMAIL INPUT"
    And "SEND RESET CODE BUTTON" is clicked
    Then the page URL contains "/verification-code"
    When the code emailed to "{data:producer-onboarding.agentEmail}" is entered in "CODE BOXES"
    And "VERIFY CODE BUTTON" is clicked
    Then the page URL contains "/password-reset"
    When the environment variable "LSTRUST_QA_PASSWORD" is entered in "NEW PASSWORD INPUT"
    And the environment variable "LSTRUST_QA_PASSWORD" is entered in "CONFIRM PASSWORD INPUT"
    And "RESET PASSWORD BUTTON" is clicked
    Then the page URL contains "/login"
    When the saved browser sessions are cleared
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    Then "Principal Agent" is displayed in "USER ROLE"

  # ---------- Not automated yet ----------

  # Pending: lockout after repeated wrong passwords (it would lock a user the later features need)
  @todo @visitor
  Scenario: Repeated wrong passwords lock the account for a while
    Given the browser opens "/login"

  # Pending: session expiry (the portal session lasts longer than a test run can wait)
  @todo @portalAdmin
  Scenario: An expired session asks the user to sign in again
    Given the browser opens "/login"
