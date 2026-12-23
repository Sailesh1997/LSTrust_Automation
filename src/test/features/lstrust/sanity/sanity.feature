@regression @sanity
Feature: Sanity - every user can sign in and reach their part of the portal
  Each user signs in, sees their own menu and profile, and signs out.
  Uses the users created by the onboarding features in the same run.

  # ---------- Sign-in page ----------

  @smoke @visitor
  Scenario: The sign-in page refuses an unknown user and empty fields
    Given the browser opens "/login"
    And the browser is on the "LS Trust Login Page"
    When "{EMAIL:nobody{RUN}}" is entered in "EMAIL INPUT"
    And "Wrong-{RUN}" is entered in "PASSWORD INPUT"
    And "SIGN IN BUTTON" is clicked
    Then "Incorrect username or password." is displayed in "SIGN IN ERROR"
    And the page URL contains "/login"
    When "" is entered in "EMAIL INPUT"
    And "" is entered in "PASSWORD INPUT"
    And "SIGN IN BUTTON" is clicked
    Then "Required" is displayed in "EMAIL ERROR"
    And "Required" is displayed in "PASSWORD ERROR"
    And "SIGN IN BUTTON" is visible
    And the page URL contains "/login"

  # ---------- Portal Admin ----------

  @smoke @portalAdmin
  Scenario: The Portal Admin dashboard shows the summary tiles and the work lists
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    And the browser is on the "Portal Shell"
    When "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    Then "Active Groups" is contained in the text of "ACTIVE GROUPS TILE"
    And "ACTIVE GROUPS TILE" contains a number
    And "Active Consumers" is contained in the text of "ACTIVE CONSUMERS TILE"
    And "ACTIVE CONSUMERS TILE" contains a number
    And "Active Agents" is contained in the text of "ACTIVE AGENTS TILE"
    And "ACTIVE AGENTS TILE" contains a number
    And "SEARCH" is visible
    And "MY ACTIVITIES" is visible
    And "MY WORK LIST" is visible

  @portalAdmin
  Scenario: The Portal Admin menu lists every admin area and each page opens
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    And the browser is on the "Portal Shell"
    Then "Admin" is displayed in "USER ROLE"
    And the items of "MENU LINKS" are, in order:
      | text            |
      | Dashboard       |
      | Groups          |
      | Proposals       |
      | Consumers       |
      | Producers       |
      | Providers       |
      | Billing         |
      | Commissions     |
      | Claims          |
      | Users           |
      | My User Profile |
      | Contact Us      |
    When "GROUPS MENU LINK" is clicked until the page URL contains "/groups/manage-accounts"
    Then "Manage Groups" is contained in the text of "HEADER"
    When "PROPOSALS MENU LINK" is clicked until the page URL contains "/proposals"
    Then "Proposals" is contained in the text of "HEADER"
    When "CONSUMERS MENU LINK" is clicked until the page URL contains "/individual/manage-individual-accounts"
    Then "Manage Consumers" is contained in the text of "HEADER"
    When "PRODUCERS MENU LINK" is clicked until the page URL contains "/admin/producers"
    Then "Manage Producers" is contained in the text of "HEADER"
    When "PROVIDERS MENU LINK" is clicked until the page URL contains "/provider/manage-providers"
    Then "Manage Providers" is contained in the text of "HEADER"
    When "BILLING MENU LINK" is clicked until the page URL contains "/admin/billing"
    Then "Billing" is contained in the text of "HEADER"
    When "CLAIMS MENU LINK" is clicked until the page URL contains "/claims/manage"
    Then "Manage Claims" is contained in the text of "HEADER"
    When "USERS MENU LINK" is clicked until the page URL contains "/manage-users"
    Then "Manage Users" is contained in the text of "HEADER"
    When "CONTACT US MENU LINK" is clicked until the page URL contains "/contact-us"
    Then "Contact Us" is contained in the text of "HEADER"

  @portalAdmin
  Scenario: The Portal Admin profile shows the role, status and email
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    And the browser is on the "Portal Shell"
    When "MY USER PROFILE MENU LINK" is clicked until the page URL contains "/view-user/"
    And the browser is on the "User Profile Page"
    Then "Portal Admin" is displayed in "ROLE"
    And "active" is displayed in "STATUS"
    And "{ENV:PORTAL_ADMIN_EMAIL}" is displayed in "EMAIL"
    And "EDIT BUTTON" is visible

  # ---------- Principal Agent (added by Producer Onboarding) ----------

  @smoke @principalAgent
  Scenario: The agent's dashboard shows the Principal Agent role, the agency and the agent tiles
    Given "producer-onboarding.agentOnboarded" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    Then "Principal Agent" is displayed in "USER ROLE"
    And "Mendes Benefit Partners" is displayed in "AGENCY NAME"
    When "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    Then "Active Groups" is contained in the text of "ACTIVE GROUPS TILE"
    And "ACTIVE GROUPS TILE" contains a number
    And "Active Agents" is contained in the text of "ACTIVE AGENTS TILE"
    And "ACTIVE AGENTS TILE" contains a number
    And "SEARCH" is visible
    And "MY ACTIVITIES" is visible
    And "MY WORK LIST" is visible

  @principalAgent
  Scenario: The agent's menu has no admin-only areas and each page opens
    Given "producer-onboarding.agentOnboarded" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    Then the items of "MENU LINKS" are, in order:
      | text             |
      | Dashboard        |
      | Groups           |
      | Proposals        |
      | Users            |
      | My Agency        |
      | Invited Agencies |
      | Agent Details    |
      | My User Profile  |
      | Contact Us       |
    When "GROUPS MENU LINK" is clicked until the page URL contains "/groups/manage-accounts"
    Then "Manage Groups" is contained in the text of "HEADER"
    When "PROPOSALS MENU LINK" is clicked until the page URL contains "/proposals"
    Then "Proposals" is contained in the text of "HEADER"
    When "USERS MENU LINK" is clicked until the page URL contains "/manage-users"
    Then "Manage Users" is contained in the text of "HEADER"
    When "INVITED AGENCIES MENU LINK" is clicked until the page URL contains "/agency/invited"
    Then "Invited Agencies" is contained in the text of "HEADER"
    When "CONTACT US MENU LINK" is clicked until the page URL contains "/contact-us"
    Then "Contact Us" is contained in the text of "HEADER"

  @principalAgent
  Scenario: The agent's profile shows the details entered when the agent was added
    Given "producer-onboarding.agentOnboarded" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "MY USER PROFILE MENU LINK" is clicked until the page URL contains "/view-user/"
    And the browser is on the "User Profile Page"
    Then "Clara Mendes" is displayed in "FULL NAME"
    And "Principal Agent" is displayed in "ROLE"
    And "active" is displayed in "STATUS"
    And "{data:producer-onboarding.agentEmail}" is displayed in "EMAIL"
    And "(912) 555-2450" is displayed in "MOBILE PHONE"
    And "Mendes Benefit Partners" is displayed in "AFFILIATION"

  # ---------- Group Admin (added by Group Onboarding) ----------

  @smoke @groupAdmin
  Scenario: The Group Admin lands on the group's account and sees only the Group Admin areas
    Given "group-onboarding.setupCompleted" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    Then "Group Admin" is displayed in "USER ROLE"
    And the page URL contains "/view-account/{data:group-onboarding.groupId}"
    And the items of "MENU LINKS" are, in order:
      | text            |
      | My Account      |
      | Users           |
      | My User Profile |
      | Contact Us      |
    When "USERS MENU LINK" is clicked until the page URL contains "/manage-users"
    Then "Manage Users" is contained in the text of "HEADER"
    When "CONTACT US MENU LINK" is clicked until the page URL contains "/contact-us"
    Then "Contact Us" is contained in the text of "HEADER"

  @groupAdmin
  Scenario: The Group Admin's profile shows the details entered when the group was added
    Given "group-onboarding.setupCompleted" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:group-onboarding.gaEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "MY USER PROFILE MENU LINK" is clicked until the page URL contains "/view-user/"
    And the browser is on the "User Profile Page"
    Then "Laura Whitfield" is displayed in "FULL NAME"
    And "Group Admin" is displayed in "ROLE"
    And "active" is displayed in "STATUS"
    And "{data:group-onboarding.gaEmail}" is displayed in "EMAIL"
    And "(912) 555-2390" is displayed in "PHONE"
    And "Office Manager" is displayed in "JOB TITLE"
    And "{data:group-onboarding.groupName}" is displayed in "AFFILIATION"

  # ---------- Employee (enrolled by the end-to-end onboarding) ----------

  @employee
  Scenario: The enrolled consumer signs in on the agent's member login and sees My Account
    Given "e2e-onboarding.consumerEnrolled" was stored earlier in this run
    And the browser is on the "Member Login Page"
    And "{data:e2e-onboarding.consumerEmail}" signs in at "/{data:e2e-onboarding.agentSuffix}/login" with the password from "LSTRUST_QA_PASSWORD"
    Then "Owen Prescott" is contained in the text of "SIGNED IN BOX"
    And "{data:e2e-onboarding.consumerEmail}" is contained in the text of "SIGNED IN BOX"
    And the page URL contains "/my-account"
    And "Owen Prescott" is contained in the text of "MY ACCOUNT NAVIGATION"
    And "Enrolled" is contained in the text of "MY ACCOUNT NAVIGATION"

  # ---------- Sign out (last, so the sessions above are not affected) ----------

  @employee
  Scenario: The consumer signs out of My Account
    Given "e2e-onboarding.consumerEnrolled" was stored earlier in this run
    And the browser is on the "Member Login Page"
    And "{data:e2e-onboarding.consumerEmail}" signs in at "/{data:e2e-onboarding.agentSuffix}/login" with the password from "LSTRUST_QA_PASSWORD"
    When "SIGN OUT BUTTON" is clicked
    Then "WELCOME BACK HEADING" is visible
    And "SIGN IN BUTTON" is visible
    And "SIGN OUT BUTTON" is not visible

  @portalAdmin
  Scenario: The Portal Admin logs out and Back does not reopen the portal
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    And the browser is on the "Portal Shell"
    When "USER MENU" is clicked
    And "LOG OUT MENU ITEM" is clicked
    And the browser is on the "LS Trust Login Page"
    Then the page URL contains "/login"
    And "SIGN IN BUTTON" is visible
    When the browser goes back to the previous page
    Then "SIGN IN BUTTON" is visible
    And "SIGNED IN MARKER" is not visible

  @principalAgent
  Scenario: The agent logs out to the sign-in page of their own website
    Given "producer-onboarding.agentOnboarded" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "USER MENU" is clicked
    And "LOG OUT MENU ITEM" is clicked
    And the browser is on the "LS Trust Login Page"
    Then the page URL contains "/{data:producer-onboarding.agentSuffix}/login"
    And "SIGN IN BUTTON" is visible
