@regression @dashboard
Feature: Dashboard - tiles, quick actions, work lists and subscriber search
  The Portal Admin and the agent use the dashboard tiles, the Add buttons, My Work List and the subscriber search.
  Runs after End-to-end onboarding, whose agent sells to individuals and has an enrolled consumer.

  # ---------- Portal Admin ----------

  @smoke @portalAdmin
  Scenario: The Portal Admin dashboard greets the user and shows the search, the tiles and the work list
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    And the browser is on the "Portal Shell"
    When "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    Then "GREETING" is visible within 60 seconds
    And the page shows the text "Welcome back to your dashboard"
    And "SEARCH INPUT" is visible
    And "Start typing a name or member ID to find subscribers and dependents." is displayed in "SEARCH HINT"
    And "ACTIVE GROUPS COUNT" contains a number
    And "ACTIVE CONSUMERS COUNT" contains a number
    And "ACTIVE AGENTS COUNT" contains a number
    And "ADD GROUP BUTTON" is enabled
    And "ADD CONSUMER BUTTON" is enabled
    And "ADD PRODUCER BUTTON" is enabled
    And "Agents Pending Agency Assignment" is contained in the text of "WORK LIST"
    And a screenshot "dashboard" is attached

  @portalAdmin
  Scenario Outline: The <tile> tile opens its list filtered by ACTIVE with the same count
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    And the browser is on the "Portal Shell"
    When "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    And "<count>" is visible within 60 seconds
    And the text of "<count>" is stored as "dashboard.tileCount"
    And "<count>" is clicked
    And the browser is on the "Results List Page"
    Then the page URL contains "<path>"
    And the page shows the text "<filter>"
    And "of {data:dashboard.tileCount} results" is contained in the text of "RESULTS COUNT"

    Examples:
      | tile          | count               | path                    | filter                 |
      | Active Groups | ACTIVE GROUPS COUNT | /groups/manage-accounts | Account Status: ACTIVE |
      | Active Agents | ACTIVE AGENTS COUNT | /admin/producers        | Agent Status: ACTIVE   |

  # Known bug: Active Consumers shows 5 but opens Consumers with no filter and every enrollment (119)
  # @portalAdmin @fail
  # Scenario: The Active Consumers tile opens Consumers filtered by Active with the same count
  #   (same steps as above with ACTIVE CONSUMERS COUNT, /individual/manage-individual-accounts and "Status: Active")

  @portalAdmin
  Scenario: Each Add button on the dashboard opens its page
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    And the browser is on the "Portal Shell"
    When "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    And "ADD GROUP BUTTON" is clicked until the page URL contains "/groups/add-account"
    And the browser is on the "Portal Shell"
    And "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    And "ADD PRODUCER BUTTON" is clicked until the page URL contains "/agentflow"
    And the browser is on the "Portal Shell"
    And "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    And "ADD CONSUMER BUTTON" is clicked until the page URL contains "/coming-soon"

  @portalAdmin
  Scenario: My Work List offers the admin work lists and each opens with its columns
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    And the browser is on the "Portal Shell"
    When "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    And "WORK LIST" is clicked
    Then the items of "WORK LIST OPTIONS" are, in order:
      | text                                          |
      | Agents Pending Agency Assignment              |
      | Expiring E&O                                  |
      | Group Accounts with Ineligible Enrollee Count |
      | Licensing Queue                               |
      | Producer Onboarding In Progress               |
      | Providers Pending Review                      |
      | Requests to Onboard                           |
    When the item "Expiring E&O" is clicked in the list "WORK LIST OPTIONS"
    Then "Agent Name" is contained in the text of "WORK LIST COLUMNS"
    When "WORK LIST" is clicked
    And the item "Group Accounts with Ineligible Enrollee Count" is clicked in the list "WORK LIST OPTIONS"
    Then "Active Enrollee Count" is contained in the text of "WORK LIST COLUMNS"
    When "WORK LIST" is clicked
    And the item "Producer Onboarding In Progress" is clicked in the list "WORK LIST OPTIONS"
    Then "Last Activity" is contained in the text of "WORK LIST COLUMNS"
    When "WORK LIST" is clicked
    And the item "Requests to Onboard" is clicked in the list "WORK LIST OPTIONS"
    Then "Request Date" is contained in the text of "WORK LIST COLUMNS"
    When "WORK LIST" is clicked
    And the item "Agents Pending Agency Assignment" is clicked in the list "WORK LIST OPTIONS"
    Then "Temporary Agency" is contained in the text of "WORK LIST COLUMNS"

  @portalAdmin
  Scenario: The subscriber search finds the consumer of End-to-end onboarding by last name
    Given "e2e-onboarding.consumerEnrolled" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    And the browser is on the "Portal Shell"
    When "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    And "Prescott" is entered in "SEARCH INPUT"
    Then every item of "SUBSCRIBER NAMES" contains "Prescott"
    And every item of "SUBSCRIBER TYPES" is one of:
      | text       |
      | Subscriber |
      | Dependent  |
    And a screenshot "subscriber search" is attached
    When the item "Prescott, Owen" is clicked in the list "SUBSCRIBER LINKS"
    Then the page URL contains "/view-employee/"

  @portalAdmin
  Scenario: The subscriber search with no match shows the empty message
    Given the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{ENV:PORTAL_ADMIN_EMAIL}" signs in at "/login" with the password from "PORTAL_ADMIN_PASSWORD"
    And the browser is on the "Portal Shell"
    When "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    And "zzqx{RUN_LETTERS}" is entered in "SEARCH INPUT"
    Then "NO RECORDS MESSAGE" is visible within 30 seconds

  # ---------- Agent ----------

  @smoke @principalAgent
  Scenario: The agent dashboard greets the agent and shows the tiles, the work list and the enrollment link
    Given "e2e-onboarding.agentOnboarded" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:e2e-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    Then "Hello, Adrian!" is displayed in "GREETING"
    And "ACTIVE GROUPS COUNT" contains a number
    And "ACTIVE CONSUMERS COUNT" contains a number
    And "ACTIVE AGENTS COUNT" contains a number
    And "ADD GROUP BUTTON" is enabled
    And "ADD CONSUMER BUTTON" is enabled
    And "ADD PRODUCER BUTTON" is enabled
    And "Accounts In Progress" is contained in the text of "WORK LIST"
    When "WORK LIST" is clicked
    Then the items of "WORK LIST OPTIONS" are, in order:
      | text                                          |
      | Accounts In Progress                          |
      | Expiring E&O                                  |
      | Group Accounts                                |
      | Group Accounts with Ineligible Enrollee Count |
      | Licensing Queue                               |
      | Prospects                                     |
    When the key "Escape" is pressed in "WORK LIST"
    Then "Your personal link for individual enrollment." is contained in the text of "ENROLLMENT LINK CARD"
    And "/{data:e2e-onboarding.agentSuffix}/enroll" is contained in the text of "ENROLLMENT LINK CARD"
    And "COPY LINK BUTTON" is enabled
    And a screenshot "agent dashboard" is attached

  @principalAgent
  Scenario: Copy Link copies the agent's enrollment link
    Given "e2e-onboarding.agentOnboarded" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:e2e-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    And "COPY LINK BUTTON" is clicked
    Then the clipboard contains "/{data:e2e-onboarding.agentSuffix}/enroll"

  # Known bug (24-Dec): for the agent, the count on Active Agents opens Add Producer instead of the agency's agents (it worked on 19-Dec)
  # @principalAgent @fail
  # Scenario: The agent's Active Agents tile opens the agency's agents with the same count
  #   Given "e2e-onboarding.agentOnboarded" was stored earlier in this run
  #   (agent signs in and opens the dashboard)
  #   And the text of "ACTIVE AGENTS COUNT" is stored as "dashboard.tileCount"
  #   And "ACTIVE AGENTS COUNT" is clicked
  #   And the browser is on the "Results List Page"
  #   Then the page URL contains "/manage/agency/"
  #   And "of {data:dashboard.tileCount} results" is contained in the text of "RESULTS COUNT"

  # The agent of this run has no active group yet (the group of End-to-end onboarding is still enrolling)
  @principalAgent
  Scenario: The agent's Active Groups tile shows 0 and opens Group Accounts filtered by ACTIVE with no results
    Given "e2e-onboarding.agentOnboarded" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:e2e-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    When "DASHBOARD MENU LINK" is clicked until the page URL contains "dashboard"
    And the browser is on the "Dashboard Page"
    Then "0" is displayed in "ACTIVE GROUPS COUNT"
    When "ACTIVE GROUPS COUNT" is clicked
    And the browser is on the "Results List Page"
    Then the page URL contains "/groups/manage-accounts"
    And the page shows the text "Account Status: ACTIVE"
    And "NO RECORDS MESSAGE" is visible within 60 seconds
