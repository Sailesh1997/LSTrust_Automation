@regression
Feature: Hybrid Group Account - what the Group Admin sees after set-up
  After Group Onboarding completes the Hybrid set-up, the Group Admin's My Account page shows the onboarded group,
  its enrollment journey, the details entered during set-up, the census members, the emails sent and the email settings.

  Every scenario looks at the group that Group Onboarding set up in the same run. Run this feature after
  Group Onboarding in the same run (npx playwright test group-onboarding hybrid-group-account); on its own every
  scenario is reported as Blocked.

  Background:
    Given the "group-onboarding" test data is loaded

  @smoke @groupAccount @groupAdmin
  Scenario: My Account shows the onboarded group with its group ID, effective date, agent and plan year
    Given the Hybrid set-up of this run is complete
    And the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens My Account
    Then the account header shows the group, status "Onboarded", its group ID, effective date, agent and plan year

  @groupAccount @groupAdmin
  Scenario: The enrollment journey shows the census done and the dates still to come
    Given the Hybrid set-up of this run is complete
    And the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens My Account
    Then the enrollment journey shows "1 of 4 milestones complete" at "25%"
    And the census upload is completed and open enrollment and the plan effective date are upcoming, on the dates entered during set-up

  @groupAccount @groupAdmin
  Scenario: Account Details show the company, the Group Administrator and the Broker of Record
    Given the Hybrid set-up of this run is complete
    And the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens My Account
    Then Company Information shows the details entered during set-up
    And the Group Administrator is shown with title, phone and email
    And the Broker of Record is the selling agent of the group

  @groupAccount @groupAdmin
  Scenario: Members lists the census members, new from the effective date
    Given the Hybrid set-up of this run is complete
    And the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens My Account
    And the Group Admin opens the account tab "Members"
    Then every census member is listed as "New" in the class "All Members" from the effective date
    And members can be added manually or from a census file

  @groupAccount @groupAdmin
  Scenario: Emails lists the set-up emails sent to the Group Admin
    Given the Hybrid set-up of this run is complete
    And the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens My Account
    And the Group Admin opens the account tab "Emails"
    Then these emails are listed as "Sent":
      | subject                                  |
      | It's Time: Set Up Your Group Account Now |
      | Your Group Setup Is Complete             |

  @groupAccount @groupAdmin
  Scenario: Email Settings offer sending the enrollment emails from the Group Admin's own address
    Given the Hybrid set-up of this run is complete
    And the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens My Account
    And the Group Admin opens the account tab "Email Settings"
    Then Email Settings offer sending the enrollment emails from the Group Admin's own address
