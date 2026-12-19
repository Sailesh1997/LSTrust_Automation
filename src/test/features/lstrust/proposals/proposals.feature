@regression @proposals
Feature: Proposals - an agent quotes a prospective group
  Agent from Producer Onboarding creates a proposal in six steps and sends it to the prospect.
  Runs after Producer Onboarding.

  Background:
    Given the "producer-onboarding" test data is loaded
    And the "proposals" test data is added

  # ---------- Proposals list ----------

  @smoke @principalAgent
  Scenario: A newly onboarded agent has no proposals yet
    Given the agent of this run has completed onboarding
    And the agent of this run is signed in
    When the agent opens Proposals
    Then the proposal list says "No Proposal Created by You" with the filters "Status: All" and "Agent: Me"

  # ---------- Step 1: Prospect Details ----------

  @principalAgent
  Scenario: Prospect Details cannot continue with the required fields empty
    Given the agent of this run has completed onboarding
    And the agent of this run is signed in
    When the agent opens Create Proposal
    And the agent clicks Next on the proposal
    Then "Required" is shown for these prospect fields:
      | field                    |
      | Requested Effective Date |
      | Group Name               |
      | City                     |
      | Zip Code                 |
      | Eligible Employee Count  |
      | Contact First Name       |
      | Contact Last Name        |
      | Email                    |
      | Proposal Name            |
      | Valid Until              |
    And the proposal stays on step "Prospect Details"

  @principalAgent
  Scenario: The address suggestion fills in the city, state and ZIP code, and Valid Until follows the effective date
    Given the agent of this run has completed onboarding
    And the agent of this run is signed in
    When the agent opens Create Proposal
    And the agent chooses the address suggestion from the test data
    Then the city, state and ZIP code are filled in from the address
    When the agent enters the requested effective date from the test data
    Then Valid Until is filled in as 30 days after the requested effective date

  @smoke @principalAgent
  Scenario: The agent saves the prospect details and moves on to Employee Census
    Given the agent of this run has completed onboarding
    And the agent of this run is signed in
    When the agent opens Create Proposal
    And the agent enters the prospect details from the test data
    And the agent saves the prospect details with Next
    Then the proposal opens on step "Employee Census"

  @principalAgent
  Scenario: A second prospect with the same name is refused for the same agent
    Given the agent of this run is signed in
    And the prospect of this run was saved
    When the agent opens Create Proposal
    And the agent enters the prospect details from the test data
    And the agent clicks Next on the proposal
    Then the proposal shows "A prospect named {PROSPECT} already exists for this agent" under "Please review before continuing"
    And the proposal stays on step "Prospect Details"

  # ---------- Step 2: Employee Census ----------

  @principalAgent
  Scenario: Employee Census asks how to add the employees before it can continue
    Given the agent of this run is signed in
    When the agent opens proposal step "Employee Census"
    Then Employee Census offers a census file upload or manual entry
    And the proposal Next button is disabled

  @smoke @principalAgent
  Scenario: The agent adds the employees one by one
    Given the agent of this run is signed in
    When the agent opens proposal step "Employee Census"
    And the agent adds the employees from the test data manually
    Then the census lists every employee with date of birth, sex, ZIP code, state, spouse and children
    When the agent clicks Next on the proposal
    Then the proposal opens on step "Plans to Quote"

  # ---------- Step 3: Plans to Quote ----------

  @principalAgent
  Scenario: Plans to Quote needs at least one major medical bundle
    Given the agent of this run is signed in
    When the agent opens proposal step "Plans to Quote"
    And no bundle is picked
    And the agent clicks Next on the proposal
    Then the proposal shows "Pick at least one major medical plan bundle to quote." under "Please review before continuing"
    And the proposal stays on step "Plans to Quote"

  @smoke @principalAgent
  Scenario: The agent picks two bundles for the prospect to compare
    Given the agent of this run is signed in
    When the agent opens proposal step "Plans to Quote"
    And the agent picks the bundles from the test data
    Then the selection shows "2 bundles and 0 plans selected"
    When the agent clicks Next on the proposal
    Then the proposal opens on step "Rates & Pricing"

  # ---------- Step 4: Rates & Pricing ----------

  @smoke @principalAgent
  Scenario: Molli Health prices every employee and the lowest-cost bundle is shown
    Given the agent of this run is signed in
    When the agent opens proposal step "Rates & Pricing"
    Then Molli Health prices every employee
    And every picked bundle is priced and the lowest-cost one is shown as a monthly group total
    And the pricing can be viewed by plan, by member and for voluntary plans
    When the agent clicks Next on the proposal
    Then the proposal opens on step "Proposal Document"

  # Known bug: Rates & Pricing asks for the rates only twice; if Molli Health takes longer, "0 of N members priced" stays until a reload
  # @principalAgent @fail
  # Scenario: Rates & Pricing shows the rates once Molli Health has priced every employee, without a reload
  #   Given the agent of this run is signed in
  #   When the agent opens proposal step "Rates & Pricing" while Molli Health is still pricing
  #   Then the page shows "Rates retrieved" once the portal API says the rates are calculated

  # ---------- Step 5: Proposal Document ----------

  @principalAgent
  Scenario: The proposal document starts with every section and the agent's contact details
    Given the agent of this run is signed in
    When the agent opens proposal step "Proposal Document"
    Then the L&S Trust template is chosen with every section included
    And the cover message names the prospect and the contact details are the agent's
    And a PDF and an editable PowerPoint will be created
    And the cover preview shows the prospect, the employees quoted and the effective date

  @smoke @principalAgent
  Scenario: Creating the proposal files opens Review & Send
    Given the agent of this run is signed in
    When the agent opens proposal step "Proposal Document"
    And the agent creates the proposal files with Next
    Then the proposal opens on step "Review & Send"

  # ---------- Step 6: Review & Send ----------

  @principalAgent
  Scenario: Review & Send sums up the proposal and prepares the email to the prospect
    Given the agent of this run is signed in
    When the agent opens proposal step "Review & Send"
    Then the proposal summary shows the prospect, dates, members quoted, group total and template
    And the PDF and PowerPoint files are named after the prospect and the effective month
    And the email goes to the prospect contact with the agent in copy and both files attached
    And nothing has been sent for this version yet

  @principalAgent
  Scenario: A proposal whose files are created is listed as Generated
    Given the agent of this run is signed in
    When the agent opens Proposals
    Then the proposal is listed with status "GENERATED", its effective date, members, lowest monthly total and valid-until date

  @smoke @principalAgent
  Scenario: The agent sends the proposal to the prospect
    Given the agent of this run is signed in
    When the agent opens proposal step "Review & Send"
    And the agent sends the proposal
    Then Proposal Sent confirms that the prospect contact will get the PDF and PowerPoint

  @prospect
  Scenario: The prospect receives the proposal with the PDF and PowerPoint attached
    Given the proposal of this run was sent
    Then the prospect contact receives the proposal email with the PDF and PowerPoint attached

  # ---------- After sending ----------

  @principalAgent
  Scenario: The sent proposal is listed as Sent with its actions
    Given the proposal of this run was sent
    And the agent of this run is signed in
    When the agent opens Proposals
    Then the proposal is listed with status "SENT", its effective date, members, lowest monthly total and valid-until date
    And the proposal actions offer:
      | action               |
      | View Proposal        |
      | Edit                 |
      | Download PDF         |
      | Download PowerPoint  |
      | Archive              |

  @principalAgent
  Scenario: Proposal Details show the proposal, its version and the email sent
    Given the proposal of this run was sent
    And the agent of this run is signed in
    When the agent opens the proposal details
    Then the proposal details show status "SENT", version 1 and the effective date
    And the proposal information shows the agent, agency, proposal number, prospect contact, dates, members and lowest total
    And the email history shows the proposal email to the prospect with the agent in copy and both files
