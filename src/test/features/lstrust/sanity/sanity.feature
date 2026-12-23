@regression @sanity
Feature: Sanity - every user can sign in and reach their part of the portal
  Each user signs in, sees their own menu and profile, and signs out.
  Uses the users created by the other features in the same run.

  Background:
    Given the "sanity" test data is loaded

  # ---------- Sign-in page ----------

  @smoke @visitor
  Scenario: The sign-in page refuses an unknown user and empty fields
    Given web browser is opened at "/login"
    And web browser is landed on the "LS Trust Login Page"
    When "{MAILBOX:nobody{RUN}}" is entered in "Email Input"
    And "Wrong-{RUN}" is entered in "Password Input"
    And "Sign In Button" is clicked
    Then "Incorrect username or password." is displayed at "Sign In Error"
    And the page URL contains "/login"
    When "" is entered in "Email Input"
    And "" is entered in "Password Input"
    And "Sign In Button" is clicked
    Then "Required" is displayed at "Email Error"
    And "Required" is displayed at "Password Error"
    And "Sign In Button" is visible
    And the page URL contains "/login"

  # ---------- Portal Admin ----------

  @smoke @portalAdmin
  Scenario: The Portal Admin dashboard shows the summary tiles and the work lists
    Given the Portal Admin is signed in
    When the user opens "Dashboard" from the menu
    Then the dashboard shows these tiles, each with a count:
      | tile             |
      | Active Groups    |
      | Active Consumers |
      | Active Agents    |
    And the dashboard shows the search box, My Activities and My Work List

  @portalAdmin
  Scenario: The Portal Admin menu lists every admin area and each page opens
    Given the Portal Admin is signed in
    Then the menu shows exactly:
      | item            |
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
    And each of these menu pages opens with its title:
      | item       | title            | path                                  |
      | Groups     | Manage Groups    | /groups/manage-accounts               |
      | Proposals  | Proposals        | /proposals                            |
      | Consumers  | Manage Consumers | /individual/manage-individual-accounts |
      | Producers  | Manage Producers | /admin/producers                      |
      | Providers  | Manage Providers | /provider/manage-providers            |
      | Billing    | Billing          | /admin/billing                        |
      | Claims     | Manage Claims    | /claims/manage                        |
      | Users      | Manage Users     | /manage-users                         |
      | Contact Us | Contact Us       | /contact-us                           |

  @portalAdmin
  Scenario: The Portal Admin profile shows the role, status and email
    Given the Portal Admin is signed in
    When the user opens "My User Profile" from the menu
    Then the profile shows the Portal Admin's role, status and email

  # ---------- Principal Agent ----------

  @smoke @principalAgent
  Scenario: The agent's dashboard shows the Principal Agent role, the agency and the agent tiles
    Given the agent onboarded earlier in this run is signed in
    Then the header shows the role "Principal Agent" and the agency of the agent
    When the user opens "Dashboard" from the menu
    Then the dashboard shows these tiles, each with a count:
      | tile          |
      | Active Groups |
      | Active Agents |
    And the dashboard shows the search box, My Activities and My Work List

  @principalAgent
  Scenario: The agent's menu has no admin-only areas and each page opens
    Given the agent onboarded earlier in this run is signed in
    Then the menu shows exactly:
      | item             |
      | Dashboard        |
      | Groups           |
      | Proposals        |
      | Users            |
      | My Agency        |
      | Invited Agencies |
      | Agent Details    |
      | My User Profile  |
      | Contact Us       |
    And each of these menu pages opens with its title:
      | item             | title            | path                    |
      | Groups           | Manage Groups    | /groups/manage-accounts |
      | Proposals        | Proposals        | /proposals              |
      | Users            | Manage Users     | /manage-users           |
      | Invited Agencies | Invited Agencies | /agency/invited         |
      | Contact Us       | Contact Us       | /contact-us             |

  @principalAgent
  Scenario: The agent's profile shows the details entered when the agent was added
    Given the agent onboarded earlier in this run is signed in
    When the user opens "My User Profile" from the menu
    Then the profile shows the agent's name, role, status, email, mobile phone and agency

  # ---------- Group Admin ----------

  @smoke @groupAdmin
  Scenario: The Group Admin lands on the group's account and sees only the Group Admin areas
    Given the Group Admin who completed the set-up earlier in this run is signed in
    Then the Group Admin is on My Account of the group
    And the menu shows exactly:
      | item            |
      | My Account      |
      | Users           |
      | My User Profile |
      | Contact Us      |
    And each of these menu pages opens with its title:
      | item       | title        | path          |
      | Users      | Manage Users | /manage-users |
      | Contact Us | Contact Us   | /contact-us   |

  @groupAdmin
  Scenario: The Group Admin's profile shows the details entered when the group was added
    Given the Group Admin who completed the set-up earlier in this run is signed in
    When the user opens "My User Profile" from the menu
    Then the profile shows the Group Admin's name, role, status, email, phone, title and group

  # ---------- Employee (consumer) ----------

  # Not in smoke: the consumer comes from the e2e chain
  @employee
  Scenario: The enrolled consumer signs in on the agent's member login and sees My Account
    Given the consumer who enrolled earlier in this run
    When the consumer signs in on the agent's member login page
    Then the enrollment shows the consumer signed in with their name and email
    And My Account shows the consumer as "Enrolled"

  # ---------- Sign out (last, so the sessions above are not affected) ----------

  @employee
  Scenario: The consumer signs out of My Account
    Given the consumer who enrolled earlier in this run
    When the consumer signs in on the agent's member login page
    And the consumer signs out of the enrollment
    Then the member sign-in page is shown with nobody signed in

  @portalAdmin
  Scenario: The Portal Admin logs out and Back does not reopen the portal
    Given the Portal Admin is signed in
    When the Portal Admin signs out
    Then the portal sign-in page is displayed and Back does not reopen the portal

  @principalAgent
  Scenario: The agent logs out to the sign-in page of their own website
    Given the agent onboarded earlier in this run is signed in
    When the agent signs out
    Then the sign-in page of the agent's website is displayed
