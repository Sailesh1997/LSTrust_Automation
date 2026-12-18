@regression
Feature: End-to-end onboarding - Producer, Agency, Group and Consumer
  One chain on the LS Trust Portal, in dependency order:
    1. Producer - the Portal Admin adds a principal agent (Group and Individual business), who activates and completes onboarding.
    2. Agency   - that agent invites a downline agency.
    3. Group    - the Portal Admin creates a Hybrid group sold by that agent; the Group Admin activates and completes the set-up.
    4. Consumer - a consumer gets a quote and opens an account on that agent's website.

  Every scenario uses what earlier scenarios created in the same run.
  When an earlier link could not be completed, the scenario is reported as Blocked instead of Failed.

  Background:
    Given the "e2e-onboarding" test data is loaded

  # ==================== 1. Producer ====================

  @smoke @addAgent @portalAdmin
  Scenario: Portal Admin adds a principal agent and sends the invitation to onboard
    Given the Portal Admin is signed in
    And the Portal Admin opens Add Agent
    When the Portal Admin enters valid details for a new principal agent
    Then the entered agent details are kept in the form
    When the Portal Admin saves the agent and sends the invitation
    Then the agent success page confirms the invitation to onboard
    And the new agent is listed in All Agents with status "Invited"
    And the agent receives the email "It's Time To Onboard: Start Now" with a link on the agent's own website suffix

  @activation @principalAgent
  Scenario: The agent activates the account from the invitation
    Given the agent created earlier in this run
    When the agent opens the invitation link and requests a verification code
    And the agent enters the verification code from the email
    And the agent sets the new account password
    And the agent closes the welcome modal
    Then the onboarding opens on Agent Information with the details entered by the Portal Admin

  @agentOnboarding @portalAdmin @principalAgent
  Scenario: The agent completes the five onboarding steps and becomes Active
    Given the agent of this run is signed in
    When the agent opens onboarding step "License and E&O"
    And the agent adds the resident licence from the test data
    And the agent enters the E&O coverage and uploads the evidence of coverage
    And the agent clicks Next
    Then the onboarding opens on step "Agency Information"
    When the agent completes Agency Information from the test data
    And the agent clicks Next
    Then the onboarding opens on step "Background"
    When the agent answers "No" to every background question
    And the agent clicks Next
    Then the onboarding opens on step "Terms & Conditions"
    When the agent reviews all producer agreements
    And the agent accepts every acknowledgement
    And the agent types the signature name from the test data
    And the agent submits the onboarding
    Then the onboarding complete page congratulates the agent
    And the Portal Admin sees the agent in All Agents with status "Active"

  # ==================== 2. Agency ====================

  @inviteAgency @principalAgent
  Scenario: Invite Agency shows the agency and principal agent fields
    Given the agent of this run is signed in
    When the agent opens Invite Agency
    Then Invite Agency shows these fields with their mandatory markers:
      | field                                 | mandatory |
      | Agency Name                           | yes       |
      | Agency National Producer Number (NPN) | no        |
      | First Name                            | yes       |
      | Last Name                             | yes       |
      | Email Address                         | yes       |
    And the page explains the invited agency becomes a downline of the agent's agency
    And Send Invitation is disabled

  @inviteAgency @principalAgent
  Scenario Outline: Invite Agency refuses "<value>" in <field>
    Given the agent of this run is signed in
    And the agent opens Invite Agency
    When the agent enters "<value>" in the agency field "<field>"
    Then the agency field "<field>" shows the message "<message>"

    Examples:
      | field                                 | value        | message                          |
      | Agency Name                           |              | Required                         |
      | Agency National Producer Number (NPN) | 12ab         | Invalid National Producer Number |
      | First Name                            |              | Required                         |
      | Last Name                             |              | Required                         |
      | Email Address                         |              | Required                         |
      | Email Address                         | not-an-email | Invalid email                    |

  @smoke @inviteAgency @principalAgent
  Scenario: The agent invites a downline agency and tracks it in Invited Agencies
    Given the agent of this run is signed in
    And the agent opens Invite Agency
    When the agent invites the downline agency from the test data
    Then the agency is listed in Invited Agencies with its principal agent and status "Invited"
    And the principal agent of the invited agency receives the onboarding invitation

  # ==================== 3. Group ====================

  @smoke @addGroup @portalAdmin
  Scenario: Portal Admin creates a Hybrid group sold by the agent of this run
    Given the agent of this run has completed onboarding
    And the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    And the Portal Admin selects the "Hybrid" group category
    When the Portal Admin enters valid Hybrid group details
    Then the agency of the selected agent is filled in
    And the entered group details are kept in the form
    When the Portal Admin sends the group to the Group Admin
    Then the group success page confirms the new group and the invitation to the Group Admin
    And the new group is shown with status "Pending", its effective date and its agent
    And the Group Admin receives the email "It's Time: Set Up Your Group Account Now"

  @activation @groupAdmin
  Scenario: The Group Admin activates the account
    Given the Hybrid group created earlier in this run
    When the Group Admin opens the invitation link and requests a verification code
    And the Group Admin enters the verification code from the email
    And the Group Admin enters the new account password in both fields
    And the Group Admin submits the password
    And the Group Admin closes the welcome modal
    Then the Hybrid set-up opens on step "Company Details"

  @groupSetup @groupAdmin
  Scenario: Company Details shows the group, its agent and agency as entered by the Portal Admin
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Company Details"
    Then the set-up stepper shows "Company Details", "Enrollment Dates" and "Member Census"
    And Company Details shows the group data entered by the Portal Admin
    And the Agency and Group Admin Email cannot be changed by the Group Admin

  @groupSetup @portalAdmin @groupAdmin
  Scenario: The Group Admin completes the Hybrid set-up and the members are invited
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Company Details"
    And the Group Admin ticks Same as Business Address
    And the Group Admin completes Company Details with a valid organisation type and EIN
    Then the Hybrid set-up opens on step "Enrollment Dates"
    When the Group Admin enters the open enrollment dates from the test data and clicks Next
    Then the Hybrid set-up opens on step "Member Census"
    When the Group Admin uploads a census with the test members
    Then the upload summary shows every test member as successful and none with errors
    And every test member is listed in the class "All Members"
    When the Group Admin clicks Complete Setup
    And the Group Admin confirms Complete Setup
    Then the set-up completion page is displayed
    And the Portal Admin sees the group is no longer "In Progress" or "Pending"

  # ==================== 4. Consumer ====================

  @consumerEnrollment @employee @tc-PJ-19
  Scenario: The agent's website offers a quote and a member login
    Given the agent of this run has completed onboarding
    When a consumer opens the agent's website
    Then the website offers a quote and a member login

  @consumerEnrollment @employee
  Scenario: The quote asks four questions and flags each one left unanswered
    Given the agent of this run has completed onboarding
    When the consumer starts an enrollment on the agent's website
    Then the quote asks for the ZIP code, date of birth, gender and who to cover
    When the consumer asks for prices without answering
    Then every quote question shows a message and the quote stays open

  @smoke @consumerEnrollment @employee
  Scenario: The consumer gets a quote, chooses a plan, creates an account and enters their details
    Given the agent of this run has completed onboarding
    When the consumer starts an enrollment on the agent's website
    And the consumer gets a quote from the test data
    Then the plans page shows the quote and the plans with their monthly prices
    When the consumer chooses the plan from the test data
    Then the monthly cost lists the plan with its price and the total
    When the consumer continues to the account step
    Then the account step asks for the consumer's name, email and mobile phone
    When the consumer enters the account details from the test data and asks for the code
    Then the email step shows the consumer's email address and asks for the code and a password
    When the consumer enters the code from the email and creates a password
    Then the details step greets the consumer by first name
    When the consumer completes the details from the test data
    Then the enrollment moves on to the next step from the test data

  @consumerEnrollment @portalAdmin
  Scenario: The Portal Admin sees the consumer in Individual Enrollments under the agent of this run
    Given the Portal Admin is signed in
    Then the Portal Admin finds the consumer in Individual Enrollments with the agent of this run and status "In Progress"

  @consumerEnrollment @portalAdmin @employee @todo
  Scenario: The consumer reviews, signs and pays, and the enrollment becomes Enrolled
    Given the consumer of this run has saved their details
    When the consumer reviews the application
    And the consumer reads and signs the application
    And the consumer pays with the test card
    Then the confirmation shows the signed application and the coverage start date
    And the Portal Admin sees the consumer as "Enrolled"
