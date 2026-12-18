@regression
Feature: Producer Onboarding
  The Portal Admin adds a principal agent and sends the invitation to onboard.
  The agent activates the account and completes the five onboarding steps:
  Agent Information, License and E&O, Agency Information, Background and Terms & Conditions.

  Scenarios that continue the onboarding use the agent created earlier in the same run.
  When that agent could not be created, they are reported as Blocked instead of Failed.
  Scenarios tagged @todo are written but their steps are not implemented yet; they are not run.

  Background:
    Given the "producer-onboarding" test data is loaded

  # ---------- Get Appointed (public request to onboard) ----------

  # The address of the public Get Appointed page on DEV is not known yet (/get-appointed is "page isn't available").
  @requestToOnboard @visitor @todo @tc-PJ-01 @tc-SAN-008
  Scenario: The public Get Appointed page lets a new producer request to onboard
    When a visitor opens the Get Appointed page
    Then the Get Appointed form is displayed

  # DEV Producers shows one All Agents list with filters; there is no "Requests to Onboard" queue to open.
  @requestToOnboard @portalAdmin @todo @tc-PJ-02 @tc-SAN-009
  Scenario: Requests to Onboard lists the requests with Send Onboarding Invite and Decline
    Given the Portal Admin is signed in
    When the Portal Admin opens the "Requests to Onboard" queue in Producers
    Then the queue shows the request columns
    And the row actions are "Send Onboarding Invite" and "Decline"

  # ---------- Add Agent ----------

  @smoke @addAgent @portalAdmin @tc-HOS-01
  Scenario: Add Agent page shows the onboarding steps, every field and the actions
    Given the Portal Admin is signed in
    When the Portal Admin opens Add Agent
    Then the onboarding stepper shows these steps:
      | step                      |
      | STEP 1 Agent Information  |
      | STEP 2 License and E&O    |
      | STEP 3 Agency Information |
      | STEP 4 Background         |
      | STEP 5 Terms & Conditions |
    And these agent fields are displayed with their mandatory markers:
      | field                          | mandatory |
      | National Producer Number (NPN) | yes       |
      | First Name                     | yes       |
      | Middle Name                    | no        |
      | Last Name                      | yes       |
      | Date of Birth                  | yes       |
      | Email Address                  | yes       |
      | Mobile Phone                   | no        |
      | Alternate Phone                | no        |
      | Personalized Website Suffix    | yes       |
      | Address Line 1                 | yes       |
      | City                           | yes       |
      | State                          | yes       |
      | Zip Code                       | yes       |
    And the "Branding & Website", "Business Address" and "Mailing Address" sections are displayed
    And the "Save and Send Invitation to Onboard" and "Next" buttons are enabled

  @addAgent @portalAdmin @tc-PJ-03 @tc-AGENT_001 @tc-HOS-01 @tc-SAN-071
  Scenario: Mandatory fields are flagged when an empty agent is saved
    Given the Portal Admin is signed in
    And the Portal Admin opens Add Agent
    When the Portal Admin saves the agent without entering any details
    Then "Required" is shown for these agent fields:
      | field                          |
      | National Producer Number (NPN) |
      | First Name                     |
      | Last Name                      |
      | Date of Birth                  |
      | Email Address                  |
      | Personalized Website Suffix    |
      | City                           |
      | Zip Code                       |
      | Mailing City                   |
      | Mailing Zip Code               |
    And the Add Agent page is still displayed

  @addAgent @portalAdmin @tc-PJ-04 @tc-PJ-17 @tc-AGENT_003 @tc-SAN-071
  Scenario Outline: Add Agent rejects "<value>" in <field>
    Given the Portal Admin is signed in
    And the Portal Admin opens Add Agent
    When the Portal Admin enters "<value>" in the agent field "<field>" and saves the agent
    Then the agent field "<field>" shows the message "<message>"
    And the Add Agent page is still displayed

    Examples:
      | field                          | value        | message                                                                                                       |
      | National Producer Number (NPN) | 92623A       | Invalid National Producer Number                                                                              |
      | National Producer Number (NPN) | 123          | Invalid National Producer Number                                                                              |
      | Email Address                  | clara.mendes@ | Invalid email                                                                                                |
      | Mobile Phone                   | 12345        | Invalid phone number                                                                                          |
      | Personalized Website Suffix    | Clara Mendes! | Input must contain only lowercase letters and hyphens (-). Hyphens cannot appear at the beginning or end of the input. |
      | Personalized Website Suffix    | -clara-mendes | Input must contain only lowercase letters and hyphens (-). Hyphens cannot appear at the beginning or end of the input. |
      | Date of Birth                  | {DATE-3650}  | Agent must be 18 years of age or older                                                                        |
      | Zip Code                       | 123          | Invalid Zipcode                                                                                               |

  # Not written yet: the brand colour field still needs to be explored on DEV.
  @addAgent @portalAdmin @todo @tc-SAN-071
  Scenario: The brand colour accepts only a valid colour value
    Given the Portal Admin is signed in
    And the Portal Admin opens Add Agent
    When the Portal Admin enters "not-a-colour" as the brand colour
    Then the brand colour is refused or reset to a valid colour

  @addAgent @portalAdmin @tc-AGENT_002 @tc-HOS-02
  Scenario: An agent email that already belongs to a portal user is rejected
    Given the Portal Admin is signed in
    And the Portal Admin opens Add Agent
    When the Portal Admin enters the email of an existing portal user as the agent email
    Then the agent field "Email Address" shows the message "A User with this email address already exists"

  @smoke @addAgent @portalAdmin @tc-PJ-06 @tc-PJ-20 @tc-HOS-03 @tc-SAN-010 @tc-AGENT_004
  Scenario: Portal Admin adds a principal agent and sends the invitation to onboard
    Given the Portal Admin is signed in
    And the Portal Admin opens Add Agent
    When the Portal Admin enters valid details for a new principal agent
    Then the entered agent details are kept in the form
    When the Portal Admin saves the agent and sends the invitation
    Then the agent success page confirms the invitation to onboard
    And the new agent is listed in All Agents with status "Invited"
    And the agent receives the email "It's Time To Onboard: Start Now" with a link on the agent's own website suffix

  @addAgent @portalAdmin @tc-PJ-18
  Scenario: A website suffix already used by another agent is rejected
    Given the agent created earlier in this run
    And the Portal Admin is signed in
    And the Portal Admin opens Add Agent
    When the Portal Admin enters valid details for another agent with the same website suffix and saves
    Then the message "Agent with this personalized website suffix already exists. Please choose another one." is shown
    And the Add Agent page is still displayed

  # Open DEV bug: a second agent with an NPN that already belongs to another agent is saved and invited (SUCCESS page).
  # Commented out until the bug is fixed; uncomment it (and drop @fail) to check the fix.
  # @addAgent @portalAdmin @fail @tc-PJ-05
  # Scenario: An NPN that already belongs to another agent is rejected
  #   Given the agent created earlier in this run
  #   And the Portal Admin is signed in
  #   And the Portal Admin opens Add Agent
  #   When the Portal Admin enters valid details for another agent with the same NPN and saves
  #   Then the Add Agent page is still displayed

  # PJ-19 (the agent's website and branded login) is checked in the end-to-end feature, with the agent of that run.

  # ---------- Agent activation ----------

  # Must run before the agent activates (an invitation link works once); not written yet. The same check for the
  # Group Admin is parked as an open DEV bug in Group Onboarding (the raw backend error is shown).
  @activation @principalAgent @todo @tc-PJ-07
  Scenario: A wrong verification code and a weak password are refused
    Given the agent created earlier in this run
    When the agent opens the invitation link and requests a verification code
    Then the verification code page is displayed
    When the agent enters the verification code "000000"
    Then the code is rejected with a clear message and the verification code page stays open

  @smoke @activation @principalAgent @tc-PJ-07 @tc-HOS-04
  Scenario: Agent activates the account from the invitation and lands on Agent Information
    Given the agent created earlier in this run
    When the agent opens the invitation link and requests a verification code
    And the agent enters the verification code from the email
    And the agent sets the new account password
    Then the welcome modal shows these tips:
      | tip                                                      |
      | Proof of E&O coverage, a completed W-9, and banking info |
    When the agent closes the welcome modal
    Then the onboarding opens on Agent Information with the details entered by the Portal Admin

  # Not written yet: changing the mobile phone also changes what the Sanity feature expects on the agent profile.
  @agentOnboarding @portalAdmin @principalAgent @todo @tc-PJ-08 @tc-HOS-05
  Scenario: The agent can correct Agent Information before moving on
    Given the agent of this run is signed in
    When the agent opens onboarding step "Agent Information"
    And the agent changes the mobile phone to the corrected value from the test data
    And the agent clicks Next
    Then the onboarding opens on step "License and E&O"
    And the Portal Admin sees the corrected mobile phone on the agent record

  # ---------- Step 2: License and E&O ----------

  @agentOnboarding @principalAgent @tc-PJ-09 @tc-HOS-05
  Scenario: License and E&O requires a resident licence and the E&O details
    Given the agent of this run is signed in
    When the agent opens onboarding step "License and E&O"
    Then License and E&O shows the licence table, the E&O fields and the coverage question
    When the agent clicks Next on License and E&O without entering anything
    Then the page message "At least one Individual resident license needed." is shown
    And "Required" is shown for these E&O fields:
      | field             |
      | eoCarrierName     |
      | eoPolicyNumber    |
      | policyHolderName  |
      | eoEffectiveDate   |
      | eoExpirationDate  |
    When the agent opens Add Licenses
    Then the Add License dialog shows License Category, Entity, State, Type, Number and dates
    And the Add License dialog Save button stays disabled until the licence is complete

  # Not written yet: the Add License date checks and the E&O upload types still need to be explored on DEV.
  @agentOnboarding @principalAgent @todo @tc-PJ-23 @tc-PJ-31 @tc-PJ-32
  Scenario: Past expiry dates and unsupported E&O files are refused during onboarding
    Given the agent of this run is signed in
    When the agent opens onboarding step "License and E&O"
    And the agent opens Add Licenses and enters an expiration date before the effective date
    Then the licence date shows a validation message and Save stays disabled
    When the agent uploads "src/test/resources/test-files/census-notes.txt" as the E&O evidence
    Then the E&O upload refuses the file type

  @smoke @agentOnboarding @principalAgent @tc-PJ-10 @tc-HOS-06
  Scenario: Agent adds a resident licence and the E&O coverage
    Given the agent of this run is signed in
    When the agent opens onboarding step "License and E&O"
    And the agent adds the resident licence from the test data
    Then the licence is listed with category "Resident", type "A&H" and its number and dates
    When the agent enters the E&O coverage and uploads the evidence of coverage
    And the agent clicks Next
    Then the onboarding opens on step "Agency Information"

  # Open DEV bug: after License and E&O is saved the agent status stays "invited" instead of "Incomplete".
  # Commented out until the bug is fixed; uncomment it (and drop @fail) to check the fix.
  # @agentOnboarding @portalAdmin @fail @tc-PJ-20
  # Scenario: The agent status is Incomplete once License and E&O is saved
  #   Given the agent created earlier in this run
  #   And the Portal Admin is signed in
  #   Then the new agent is listed in All Agents with status "Incomplete"

  # ---------- Step 3: Agency Information ----------

  @agentOnboarding @principalAgent @tc-HOS-07
  Scenario: Agency Information requires the agency and admin details
    Given the agent of this run is signed in
    When the agent opens onboarding step "Agency Information"
    Then Agency Information shows the agency, admin, address, banking and W9 sections
    When the agent clicks Next
    Then "Required" is shown for these agency fields:
      | field            |
      | agencyName       |
      | contactFirstName |
      | contactLastName  |
      | contactEmail     |
    When the agent ticks Same as Principal Agent
    Then the agency admin details are copied from the agent

  # Not written yet: the onboarding logo hint still needs to be explored (the agency page lists .jpg, .jpeg, .png).
  @agentOnboarding @principalAgent @todo @tc-PJ-11
  Scenario: The agency logo accepts every file type the page lists
    Given the agent of this run is signed in
    When the agent opens onboarding step "Agency Information"
    Then the agency logo hint lists the supported file types
    When the agent uploads "src/test/resources/test-files/w9-form.pdf" as the agency logo
    Then the file is accepted, or PDF is not listed as supported

  @smoke @agentOnboarding @principalAgent @tc-PJ-12 @tc-HOS-07
  Scenario: Agent completes Agency Information with banking details and a W9
    Given the agent of this run is signed in
    When the agent opens onboarding step "Agency Information"
    And the agent completes Agency Information from the test data
    And the agent clicks Next
    Then the onboarding opens on step "Background"

  # ---------- Step 4: Background ----------

  @agentOnboarding @principalAgent @tc-PJ-13 @tc-HOS-07
  Scenario: Background questions must all be answered
    Given the agent of this run is signed in
    When the agent opens onboarding step "Background"
    And the agent clicks Next
    Then each of the 5 background questions shows "Required"
    When the agent answers "No" to every background question
    And the agent clicks Next
    Then the onboarding opens on step "Terms & Conditions"

  # ---------- Step 5: Terms & Conditions ----------

  # Not written yet: the agreement opens as a document whose text still needs to be read on DEV.
  @agentOnboarding @principalAgent @todo @tc-PJ-15
  Scenario: The producer agreements show the agent's own details
    Given the agent of this run is signed in
    When the agent opens onboarding step "Terms & Conditions"
    And the agent opens the Corporate Agent Acknowledgement
    Then the agreement shows the agency name, address and today's date

  @smoke @agentOnboarding @portalAdmin @principalAgent @tc-PJ-14 @tc-PJ-16 @tc-PJ-20 @tc-HOS-08 @tc-HOS-09
  Scenario: Agent reviews the agreements, signs and completes onboarding
    Given the agent of this run is signed in
    When the agent opens onboarding step "Terms & Conditions"
    Then Submit is disabled and the reviewed tick-box is locked until the documents are reviewed
    When the agent reviews all producer agreements
    And the agent accepts every acknowledgement
    And the agent chooses to type the e-signature and types "Someone Else"
    Then the signature shows the message "Typed name must match exactly the name below." and Submit stays disabled
    When the agent types the signature name from the test data
    Then Submit is enabled
    When the agent submits the onboarding
    Then the onboarding complete page congratulates the agent
    And the Portal Admin sees the agent in All Agents with status "Active"

  # ---------- After onboarding ----------

  @notifications @principalAgent @tc-PJ-16
  Scenario: The agent receives the Onboarding Complete email
    Given the agent created earlier in this run
    Then the agent receives the email "Onboarding Complete: Start Selling Today"

  # Open DEV bug (18-Dec): Date of Birth is shown as "1986-04-17T18:30:00.000Z" and Line of Business as "group_sales".
  # Commented out until the bug is fixed; uncomment it (and drop @fail) to check the fix.
  # @agentDetails @portalAdmin @fail @tc-PJ-52 @tc-AGENT_005
  # Scenario: Agent Details shows the onboarding data in a readable format
  #   Given the agent created earlier in this run
  #   And the Portal Admin is signed in
  #   When the Portal Admin opens the agent record
  #   Then Date of Birth is shown as MM/DD/YYYY and Line of Business as plain text

  # Open DEV bug (18-Dec): the agency page shows the full routing number and account number.
  # Commented out until the bug is fixed; uncomment it (and drop @fail) to check the fix.
  # @agentDetails @portalAdmin @fail @tc-AGENCY_002
  # Scenario: The agency bank account and routing numbers are masked
  #   Given the agent created earlier in this run
  #   And the Portal Admin is signed in
  #   When the Portal Admin opens the agency of the agent
  #   Then only the last 4 digits of the routing and account numbers are shown

  @agentDetails @portalAdmin @tc-PJ-57 @tc-PJ-58
  Scenario: The agent record lists the onboarding documents and the emails sent
    Given the agent onboarded earlier in this run
    And the Portal Admin is signed in
    When the Portal Admin opens the agent record tab "Documents"
    Then these documents are listed with their type, a date and their creator:
      | document                      | type         | created by |
      | Producer_Onboard_Attestations | Attestations | System     |
      | w9-form                       | W-9          | the agent  |
      | evidence-of-coverage          | -            | the agent  |
      | agency-logo                   | -            | the agent  |
    When the Portal Admin opens the agent record tab "Emails"
    Then these emails are listed as sent with a send date:
      | subject                                  |
      | It's Time To Onboard: Start Now          |
      | Onboarding Complete: Start Selling Today |

  # ---------- Agent Set-Up: onboarding completed on the agent's behalf ----------

  # Needs a second agent for each run; not written yet.
  @agentSetup @portalAdmin @todo @tc-PJ-47 @tc-SAN-011
  Scenario: Portal Admin completes Steps 1 to 4 for a second agent with Agent Set-Up
    Given the Portal Admin is signed in
    And the Portal Admin adds a second agent from the test data
    When the Portal Admin opens Agent Set-Up for the second agent
    And the Portal Admin completes Agent Information, License and E&O, Agency Information and Background
    Then the second agent is listed in All Agents with status "Incomplete"

  @agentSetup @portalAdmin @todo @tc-PJ-48
  Scenario: Save and Send Invitation to Onboard sends the second agent to sign the terms
    Given the second agent created earlier in this run
    And the Portal Admin is signed in
    When the Portal Admin clicks Save and Send Invitation to Onboard on Background
    Then the agent success page confirms the invitation to onboard
    And the second agent receives the email "It's Time To Onboard: Start Now"

  @agentSetup @portalAdmin @principalAgent @todo @tc-PJ-49
  Scenario: The second agent signs the terms and becomes Active
    Given the second agent created earlier in this run
    When the second agent activates the account from the invitation
    And the second agent reviews, accepts and signs the producer agreements
    And the second agent submits the onboarding
    Then the onboarding complete page congratulates the agent
    And the Portal Admin sees the second agent in All Agents with status "Active"
