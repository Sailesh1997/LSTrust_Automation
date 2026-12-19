@regression @groupAccount
Feature: Hybrid Group Account - what the Group Admin sees after set-up
  Group Admin checks My Account for the group set up in Group Onboarding.
  Runs after Group Onboarding.

  Background:
    Given the "group-onboarding" test data is loaded

  @smoke @groupAdmin
  Scenario: My Account shows the onboarded group with its group ID, effective date, agent and plan year
    Given the Hybrid set-up of this run is complete
    And the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens My Account
    Then the account header shows the group, status "Enrolling", its group ID, effective date, agent and plan year

  @groupAdmin
  Scenario: The enrollment journey shows the census and the open enrollment start done and the dates still to come
    Given the Hybrid set-up of this run is complete
    And the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens My Account
    Then the enrollment journey shows "2 of 4 milestones complete" at "50%"
    And the census upload and the open enrollment start are completed and the rest is upcoming, on the dates entered during set-up

  @groupAdmin
  Scenario: Account Details show the company, the Group Administrator and the Broker of Record
    Given the Hybrid set-up of this run is complete
    And the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens My Account
    Then Company Information shows the details entered during set-up
    And the Group Administrator is shown with title, phone and email
    And the Broker of Record is the selling agent of the group

  @groupAdmin
  Scenario: Members lists the census members, new from the effective date
    Given the Hybrid set-up of this run is complete
    And the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens My Account
    And the Group Admin opens the account tab "Members"
    Then every census member is listed as "New" in the class "All Members" from the effective date
    And members can be added manually or from a census file

  @groupAdmin
  Scenario: Emails lists the set-up emails sent to the Group Admin
    Given the Hybrid set-up of this run is complete
    And the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens My Account
    And the Group Admin opens the account tab "Emails"
    Then these emails are listed as "Sent":
      | subject                                  |
      | It's Time: Set Up Your Group Account Now |
      | Your Group Setup Is Complete             |

  @groupAdmin
  Scenario: Email Settings offer sending the enrollment emails from the Group Admin's own address
    Given the Hybrid set-up of this run is complete
    And the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens My Account
    And the Group Admin opens the account tab "Email Settings"
    Then Email Settings offer sending the enrollment emails from the Group Admin's own address
