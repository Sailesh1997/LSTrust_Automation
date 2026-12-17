@regression
Feature: Group Onboarding (Hybrid)
  The Portal Admin adds a Hybrid employer group and invites its Group Admin.
  The Group Admin activates the account and completes the three set-up steps:
  Company Details, Enrollment Dates and Member Census.

  Scenarios that continue the onboarding use the group created earlier in the same run.
  When that group could not be created, they are reported as Blocked instead of Failed.
  Scenarios tagged @todo are written but their steps are not implemented yet; they are not run.

  Background:
    Given the "group-onboarding" test data is loaded

  # ---------- Add New Employer Group ----------

  @smoke @addGroup @portalAdmin @tc-HY-01 @tc-HY-02
  Scenario: Add New Employer Group page shows every Hybrid field, section and action
    Given the Portal Admin is signed in
    When the Portal Admin opens Add New Employer Group
    Then the Add New Employer Group page is displayed
    When the Portal Admin selects the "Hybrid" group category
    Then these group fields are displayed with their mandatory markers:
      | field                    | mandatory |
      | Agent                    | yes       |
      | Agency                   | yes       |
      | Requested Effective Date | yes       |
      | Group Name               | yes       |
      | Eligible Member Count    | yes       |
      | Address 1                | yes       |
      | Address 2                | no        |
      | City                     | yes       |
      | State                    | yes       |
      | Zip Code                 | yes       |
      | Group Admin First Name   | yes       |
      | Group Admin Middle Name  | no        |
      | Group Admin Last Name    | yes       |
      | Group Admin Title        | no        |
      | Group Admin Email        | yes       |
      | Group Admin Phone        | yes       |
    And the "Group Information" and "Group Administrator Information" sections are displayed
    And the Products & Carriers section is not offered for a Hybrid group
    And the "Send to Group" and "Start Group Set-Up" buttons are enabled

  @addGroup @portalAdmin @tc-HY-04 @tc-GROUP_001 @tc-HOS-10 @tc-SAN-055
  Scenario: Mandatory fields are flagged when an empty Hybrid group is sent
    Given the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    And the Portal Admin selects the "Hybrid" group category
    When the Portal Admin sends the group without entering any details
    Then "Required" is shown for these group fields:
      | field                    |
      | Agency                   |
      | Requested Effective Date |
      | Group Name               |
      | Eligible Member Count    |
      | City                     |
      | Zip Code                 |
      | Group Admin First Name   |
      | Group Admin Last Name    |
      | Group Admin Email        |
    And the Add New Employer Group page is still displayed

  @addGroup @portalAdmin @tc-HY-05 @tc-SAN-057 @tc-SAN-058 @tc-SAN-059
  Scenario Outline: Add Group rejects "<value>" in <field>
    Given the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    And the Portal Admin selects the "Hybrid" group category
    When the Portal Admin enters "<value>" in the group field "<field>" and sends the group
    Then the group field "<field>" shows the message "<message>"
    And the Add New Employer Group page is still displayed

    Examples:
      | field                    | value                 | message                            |
      | Requested Effective Date | {MID_OF_MONTH+2}      | Value must be the first of a month |
      | Eligible Member Count    | abc                   | Invalid integer                    |
      | Zip Code                 | 123                   | Invalid Zipcode                    |
      | Zip Code                 | abcde                 | Invalid Zipcode                    |
      | Group Admin Email        | laura.whitfield@      | Invalid email                      |
      | Group Admin Phone        | 12345                 | Invalid phone number               |

  @addGroup @portalAdmin @tc-HY-05 @tc-GROUP_005 @tc-GROUP_006 @tc-SAN-056
  Scenario Outline: Eligible Member Count "<value>" is refused
    Given the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    And the Portal Admin selects the "Hybrid" group category
    When the Portal Admin enters "<value>" in the group field "Eligible Member Count" and sends the group
    Then a validation message is shown for the group field "Eligible Member Count"
    And the Add New Employer Group page is still displayed

    Examples:
      | value |
      | 1.5   |

    # Open bug 22 (Master GROUP_005, GROUP_006): 0 and -5 are accepted with no message.
    # Commented out until the bug is fixed; uncomment it (and drop @fail) to check the fix.
    # @fail
    # Examples:
    #   | value |
    #   | 0     |
    #   | -5    |

  # The past date shows no message while the rest of the form is empty; the check needs a fully filled form.
  @addGroup @portalAdmin @todo @tc-GROUP_007
  Scenario: A requested effective date in the past is refused
    Given the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    And the Portal Admin selects the "Hybrid" group category
    When the Portal Admin enters "{FIRST_OF_MONTH+0}" in the group field "Requested Effective Date" and sends the group
    Then a validation message is shown for the group field "Requested Effective Date"
    And the Add New Employer Group page is still displayed

  @addGroup @portalAdmin @todo @tc-GROUP_008
  Scenario: An effective date typed without dashes is formatted as a date
    Given the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    And the Portal Admin selects the "Hybrid" group category
    When the Portal Admin types the first of next month without dashes in "Requested Effective Date"
    Then the field shows the date in the format MM-DD-YYYY

  @addGroup @portalAdmin @tc-HY-09 @tc-GROUP_002 @tc-HOS-11
  Scenario: A Group Admin email that already belongs to a portal user is rejected
    Given the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    And the Portal Admin selects the "Hybrid" group category
    When the Portal Admin enters the email of an existing portal user as the Group Admin Email
    Then the group field "Group Admin Email" shows the message "A User with this email address already exists"

  @addGroup @portalAdmin @todo @tc-HY-03
  Scenario: Products picked under Traditional are dropped when the category is switched to Hybrid
    Given the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    When the Portal Admin selects the "Traditional" group category and picks a product
    And the Portal Admin selects the "Hybrid" group category
    Then the Products & Carriers section is not offered for a Hybrid group
    And no product is kept for the group

  @addGroup @portalAdmin @todo @tc-HY-06 @tc-PJ-43 @tc-SAN-020
  Scenario: An agent who has not finished onboarding is not offered as the selling agent
    Given the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    And the Portal Admin selects the "Hybrid" group category
    When the Portal Admin searches the Agent field for the invited agent from the test data
    Then the invited agent is not offered

  @addGroup @portalAdmin @todo @tc-PJ-45
  Scenario: A terminated agent is not offered as the selling agent
    Given the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    And the Portal Admin selects the "Hybrid" group category
    When the Portal Admin searches the Agent field for the terminated agent from the test data
    Then the terminated agent is not offered

  @smoke @addGroup @portalAdmin @todo @tc-PJ-44
  Scenario: An active, licensed agent can be picked and the agency is filled in
    Given the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    And the Portal Admin selects the "Hybrid" group category
    When the Portal Admin picks the agent from the test data
    Then the agency of the selected agent is filled in
    And no producer validation message is shown

  @smoke @addGroup @portalAdmin @tc-HY-07 @tc-GROUP_004 @tc-HOS-12 @tc-HOS-13
  Scenario: Portal Admin creates a Hybrid group and the Group Admin is invited
    Given the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    And the Portal Admin selects the "Hybrid" group category
    When the Portal Admin enters valid Hybrid group details
    Then the agency of the selected agent is filled in
    And the entered group details are kept in the form
    When the Portal Admin sends the group to the Group Admin
    Then the group success page confirms the new group and the invitation to the Group Admin
    And the new group is shown with status "Pending", its effective date and its agent
    And the Group Admin receives the email "It's Time: Set Up Your Group Account Now"

  @groupManagement @portalAdmin @todo @tc-GROUP_009 @tc-HY-42
  Scenario: The new group is found in Groups and in the Hybrid Groups queue
    Given the Hybrid group created earlier in this run
    And the Portal Admin is signed in
    When the Portal Admin searches Group Accounts for the group name
    Then the group is listed with its agent, effective date and status
    When the Portal Admin opens the "Hybrid Groups" queue
    Then the group is listed in the Hybrid Groups queue

  # ---------- Group Admin activation ----------

  # Open DEV bug: a wrong code shows the raw backend error (GraphQL error / traceId) instead of a readable message.
  # Commented out until the bug is fixed; uncomment it (and drop @fail) to check the fix.
  # @activation @groupAdmin @fail @tc-HY-11
  # Scenario: A wrong verification code is rejected with a clear message
  #   Given the Hybrid group created earlier in this run
  #   When the Group Admin opens the invitation link and requests a verification code
  #   Then the verification code page is displayed
  #   When the Group Admin enters the verification code "000000"
  #   Then the code is rejected with a clear message and the verification code page stays open

  @smoke @activation @groupAdmin @tc-HY-10 @tc-HY-11 @tc-HY-71 @tc-GA_001 @tc-HOS-14
  Scenario: Group Admin activates the account with a strong password
    Given the Hybrid group created earlier in this run
    When the Group Admin opens the invitation link and requests a verification code
    And the Group Admin enters the verification code from the email
    Then the Create Your Password page lists the password rules:
      | rule                         |
      | At least 8 characters        |
      | Contains an uppercase letter |
      | Contains a number            |
      | Contains a special character |
    And the password is rated "Too weak" and Submit stays disabled
    When the Group Admin enters the weak password "short"
    Then the password is rated "Weak" and Submit stays disabled
    When the Group Admin enters a strong password with a different confirmation
    Then the message "Passwords must match" is shown and Submit stays disabled
    When the Group Admin enters the new account password in both fields
    Then the password is rated "Strong" and Submit is enabled
    When the Group Admin submits the password
    Then the welcome modal shows these tips:
      | tip                                                             |
      | Setting up your group and members should take about 15 minutes |
      | The set-up steps display on the top progress bar               |
      | Log out and finish later if you need to                        |
      | Phone, email or chat support is available                      |
    When the Group Admin closes the welcome modal
    Then the Hybrid set-up opens on step "Company Details"

  # ---------- Set-up step 1: Company Details ----------

  @smoke @groupSetup @groupAdmin @tc-HY-12 @tc-HY-13 @tc-HY-14 @tc-GA_003 @tc-HOS-16
  Scenario: Company Details shows the group data and validates organisation and mailing address
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Company Details"
    Then the set-up stepper shows "Company Details", "Enrollment Dates" and "Member Census"
    And Company Details shows the group data entered by the Portal Admin
    And the Agency and Group Admin Email cannot be changed by the Group Admin
    When the Group Admin clicks Next on Company Details without a mailing address
    Then the page message "Group address with address type, address line 1, city, state and zip code is required." is shown
    When the Group Admin ticks Same as Business Address
    Then the mailing address is copied from the business address and locked
    When the Group Admin selects "Other" as Type of Organization and clicks Next
    Then the company field "Other (Explain)" shows the message "Required"
    When the Group Admin completes Company Details with a valid organisation type and EIN
    Then the Hybrid set-up opens on step "Enrollment Dates"

  @groupSetup @groupAdmin @todo @tc-HY-16 @tc-GA_002 @tc-HOS-15
  Scenario: Company Details cannot continue with required fields empty
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Company Details"
    And the Group Admin clears the required company fields and clicks Next
    Then "Required" is shown for each cleared company field
    And Company Details stays open

  @groupSetup @groupAdmin @todo @tc-HY-15 @tc-GA_002 @tc-SAN-060
  Scenario Outline: Federal Tax ID "<tin>" is refused
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Company Details"
    And the Group Admin enters "<tin>" as the Federal Tax ID and clicks Next
    Then the company field "Federal Tax ID" shows a validation message
    And Company Details stays open

    Examples:
      | tin        |
      | 12345678   |
      | 1234567890 |
      | 12-34A6789 |

  @groupSetup @groupAdmin @todo @tc-HY-15 @tc-SAN-060
  Scenario: A Federal Tax ID already used by another group is refused
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Company Details"
    And the Group Admin enters the Federal Tax ID of another group from the test data and clicks Next
    Then the company field "Federal Tax ID" shows a validation message
    And Company Details stays open

  # ---------- Set-up step 2: Enrollment Dates ----------

  @groupSetup @groupAdmin @tc-HY-17 @tc-HY-18 @tc-GA_004 @tc-HOS-17
  Scenario: Enrollment Dates requires both dates and an end date after the start date
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Enrollment Dates"
    Then Enrollment Dates shows the group name, both open enrollment dates and the Previous and Next buttons
    When the Group Admin clears both open enrollment dates and clicks Next
    Then "Required" is shown for the open enrollment start date and end date
    When the Group Admin enters open enrollment from "{DATE+10}" to "{DATE+8}" and clicks Next
    Then the end date shows the message "Date must be after Open Enrollment Start Date"

  @groupSetup @groupAdmin @tc-HY-19
  Scenario: Open enrollment cannot start in the past
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Enrollment Dates"
    And the Group Admin enters open enrollment from "{DATE-3}" to "{MID_OF_MONTH+1}" and clicks Next
    Then the open enrollment dates are refused and Enrollment Dates stays open

  # Open DEV bug: an open enrollment ending after the 15th is saved and set-up moves on to Member Census.
  # Commented out until the bug is fixed; uncomment it (and drop @fail) to check the fix.
  # @groupSetup @groupAdmin @fail @tc-HY-73 @tc-SAN-061
  # Scenario: Open enrollment must end by the 15th of the month before the effective date
  #   Given the Group Admin of the group created earlier in this run is signed in
  #   When the Group Admin opens set-up step "Enrollment Dates"
  #   And the Group Admin enters open enrollment from "{DATE+10}" to "{DAY16_OF_MONTH+1}" and clicks Next
  #   Then the open enrollment dates are refused and Enrollment Dates stays open

  @groupSetup @groupAdmin @todo @tc-HY-73 @tc-HY-20
  Scenario: The end date defaults to the 15th of the month before the effective date
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Enrollment Dates"
    Then the open enrollment end date defaults to the 15th of the month before the effective date
    And the end date tooltip explains the 15th rule
    And the end date picker disables every day after that 15th

  @groupSetup @groupAdmin @todo @tc-HY-19
  Scenario: Open enrollment longer than 45 days is refused
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Enrollment Dates"
    And the Group Admin enters an open enrollment window of 46 days and clicks Next
    Then the open enrollment dates are refused and Enrollment Dates stays open

  @smoke @groupSetup @groupAdmin @tc-HY-18 @tc-GA_005 @tc-HOS-18
  Scenario: Valid open enrollment dates are saved
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Enrollment Dates"
    And the Group Admin enters the open enrollment dates from the test data and clicks Next
    Then the Hybrid set-up opens on step "Member Census"

  @groupSetup @groupAdmin @todo @tc-HY-34
  Scenario: Previous and Next keep the entered data
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Member Census"
    And the Group Admin clicks Previous
    Then the Hybrid set-up opens on step "Enrollment Dates"
    And the saved open enrollment dates are shown
    When the Group Admin clicks Next
    Then the Hybrid set-up opens on step "Member Census"

  @groupSetup @groupAdmin @todo @tc-HY-72 @tc-HY-77
  Scenario: Hybrid set-up steps use Member wording and show no help links
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens each Hybrid set-up step
    Then no step shows "View Page Instructions" or "Watch Video"
    And the steps say "Member" and not "Employee"

  @groupSetup @groupAdmin @todo @tc-HY-38 @tc-HY-60
  Scenario: Old and Traditional set-up links lead back to the Hybrid wizard
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens the old Policyholder Signature link of the group
    Then the Hybrid set-up opens on step "Member Census"
    When the Group Admin opens a Traditional set-up link of the group
    Then no Traditional set-up page is shown for the Hybrid group

  # ---------- Set-up step 3: Member Census ----------

  @census @groupAdmin @tc-HY-24 @tc-CENSUS_011
  Scenario: Member Census accepts only Excel files
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Member Census"
    Then Member Census shows the upload area, the template link and the members table
    When the Group Admin uploads "src/test/resources/test-files/evidence-of-coverage.pdf" as the census
    Then the census upload shows "This isn't an Excel file. Use the template, saved as .xls or .xlsx."
    When the Group Admin uploads "src/test/resources/test-files/census-notes.txt" as the census
    Then the census upload shows "This isn't an Excel file. Use the template, saved as .xls or .xlsx."

  @census @groupAdmin @todo @tc-HY-21 @tc-CENSUS_001 @tc-SAN-051
  Scenario: The census template downloads with its instructions
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Member Census"
    And the Group Admin downloads the census file template
    Then the template is an Excel file with the member columns and an instructions sheet

  @census @groupAdmin @tc-HY-23 @tc-GA_006
  Scenario: Set-up cannot be completed while a census member has no email address
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Member Census"
    And the Group Admin uploads a census with the test members and one member without an email address
    And the Group Admin completes the set-up and confirms the invitations
    Then the page message "All steps must be completed before set-up can be finished." is shown
    And Member Census stays open

  @census @groupAdmin @tc-HY-23 @tc-HOS-20
  Scenario: A census row without an email address is reported after upload
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Member Census"
    And the Group Admin deletes every member from the census
    And the Group Admin uploads a census with the test members and one member without an email address
    Then the upload summary reports 1 member with errors

  @census @groupAdmin @tc-HY-23 @tc-CENSUS_002 @tc-CENSUS_004 @tc-CENSUS_005 @tc-CENSUS_007 @tc-CENSUS_003 @tc-CENSUS_006 @tc-CENSUS_009 @tc-CENSUS_010
  Scenario Outline: A census row with <problem> is reported and not added
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Member Census"
    And the Group Admin deletes every member from the census
    And the Group Admin uploads a census with the test members and one member with "<column>" set to "<value>"
    Then the upload summary reports 1 member with errors

    Examples:
      | problem                  | column        | value                       |
      | no last name             | Last Name     |                             |
      | no sex                   | Sex           |                             |
      | an invalid zip code      | Zip           | 12A                         |
      | an invalid email address | Email Address | chloe.bennett.everestek.com |
      | a birth date in future   | Birthdate     | 01-01-{YEAR+3}              |

    # Open bugs from the Master suite (CENSUS_003, CENSUS_009): these rows are accepted today.
    # Commented out until the bug is fixed; uncomment it (and drop @fail) to check the fix.
    # @fail
    # Examples:
    #   | problem                | column    | value      |
    #   | no date of birth       | Birthdate |            |
    #   | no address             | Address 1 |            |

  # Open bug (Master CENSUS_010, Bug 53): rows with errors are added to the member list in red.
  # Commented out until the bug is fixed; uncomment it (and drop @fail) to check the fix.
  # @census @groupAdmin @fail @tc-CENSUS_010 @tc-HY-23
  # Scenario: A census row with an error is not added to the members
  #   Given the Group Admin of the group created earlier in this run is signed in
  #   When the Group Admin opens set-up step "Member Census"
  #   And the Group Admin deletes every member from the census
  #   And the Group Admin uploads a census with the test members and one member with "Sex" set to ""
  #   Then the member with the error is not listed on the census

  @census @groupAdmin @todo @tc-CENSUS_008
  Scenario: Two census rows with the same email address are reported
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Member Census"
    And the Group Admin uploads a census where two members share one email address
    Then the upload summary reports 1 member with errors
    And only one of the two members is listed on the census

  @census @groupAdmin @todo @tc-HY-84
  Scenario: A census file that cannot be read changes nothing
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Member Census"
    And the Group Admin notes the members listed on the census
    And the Group Admin uploads an Excel file that is not a census
    Then an upload error is shown
    And the census still lists the same members

  # Open DEV bug: uploading the same members again ends in "Needs attention" (their emails are reported as in use).
  # Commented out until the bug is fixed; uncomment it (and drop @fail) to check the fix.
  # @census @groupAdmin @fail @tc-HY-80
  # Scenario: Uploading the same members again updates them instead of reporting their emails as in use
  #   Given the Group Admin of the group created earlier in this run is signed in
  #   When the Group Admin opens set-up step "Member Census"
  #   And the Group Admin uploads a census with the draft members
  #   And the Group Admin uploads the same draft census again
  #   Then the upload summary shows every draft member as successful and none with errors

  # Open DEV bug: members missing from the new file stay on the census (the new file is added, not swapped in).
  # Commented out until the bug is fixed; uncomment it (and drop @fail) to check the fix.
  # @census @groupAdmin @fail @tc-HY-25 @tc-HY-80 @tc-CENSUS_012
  # Scenario: Uploading a new census replaces the current one
  #   Given the Group Admin of the group created earlier in this run is signed in
  #   When the Group Admin opens set-up step "Member Census"
  #   Then Member Census warns that a new upload replaces the current census
  #   When the Group Admin uploads a census with the replacement members
  #   Then only the replacement members are listed on the census

  @census @groupAdmin @todo @tc-HY-26 @tc-CENSUS_013
  Scenario: A census row can be edited and deleted with confirmation
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Member Census"
    And the Group Admin edits the first member's last name
    Then the census shows the new last name
    When the Group Admin deletes the first member and cancels the confirmation
    Then the member is still listed
    When the Group Admin deletes the first member and confirms
    Then the member is no longer listed, also after the page is reloaded

  @groupSetup @groupAdmin @tc-HY-27 @tc-GA_006 @tc-HOS-19
  Scenario: Complete Setup is refused while the census is empty
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Member Census"
    And the Group Admin deletes every member from the census
    And the Group Admin completes the set-up and confirms the invitations
    Then the page message "All steps must be completed before set-up can be finished." is shown
    And Member Census stays open

  @smoke @census @groupAdmin @tc-HY-22 @tc-HY-28 @tc-HOS-21
  Scenario: Group Admin builds the census from a valid file
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Member Census"
    And the Group Admin deletes every member from the census
    And the Group Admin uploads a census with the test members
    Then the upload summary shows every test member as successful and none with errors
    And every test member is listed in the class "All Members"

  # ---------- Set-up completion ----------

  @smoke @groupSetup @portalAdmin @groupAdmin @tc-HY-59 @tc-GA_007 @tc-HOS-22
  Scenario: Group Admin completes the Hybrid set-up
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens set-up step "Member Census"
    And the Group Admin clicks Complete Setup
    Then the confirmation "Invitations will be sent to the members on your census. Do you want to allow the system to send these invitations?" is shown with Cancel and Complete Setup
    When the Group Admin confirms Complete Setup
    Then the set-up completion page is displayed
    And the Portal Admin sees the group is no longer "In Progress" or "Pending"

  # 26-Nov: no invitation arrived within 4 minutes of completion although open enrollment starts today.
  # Confirm whether invites are sent at completion or by the nightly job before treating this as a defect.
  @notifications @employee @todo @tc-HY-48 @tc-GA_008 @tc-HOS-23
  Scenario: Every census member receives the enrollment invitation
    Given the Hybrid group created earlier in this run
    Then every test member receives the email "L&S Trust - It's Time to Enroll!"

  @notifications @employee @todo @tc-HY-90
  Scenario: The enrollment invitation carries the branded enrollment link
    Given the Hybrid group created earlier in this run
    Then the enrollment link in the members' invitation uses the agent's website suffix
    And the link opens the member sign-up for the group

  @notifications @groupAdmin @tc-HY-66
  Scenario: The Group Admin is told that set-up is complete
    Given the Hybrid group created earlier in this run
    Then the Group Admin receives the email "Your Group Setup Is Complete"

  @notifications @principalAgent @todo @tc-HY-66
  Scenario: The agent is told that the group set-up is complete
    Given the Hybrid group created earlier in this run
    Then the agent of the group receives the set-up complete email

  @groupManagement @portalAdmin @todo @tc-HY-39 @tc-HY-40 @tc-HY-41 @tc-HY-65
  Scenario: The Hybrid group page shows only the Hybrid tabs and the set-up milestones
    Given the Hybrid group created earlier in this run
    And the Portal Admin is signed in
    When the Portal Admin opens the group account page
    Then the tabs "Account Details", "Employees" and "Emails" are shown and no Traditional tab
    And Account Details shows the company, addresses, masked Federal Tax ID, Group Administrator and Broker of Record
    And the enrollment journey shows the set-up completion date

  @groupManagement @groupAdmin @todo @tc-GA_009
  Scenario: The Group Admin follows each member's enrollment status
    Given the Group Admin of the group created earlier in this run is signed in
    When the Group Admin opens Members
    Then every test member is listed with the enrollment status "Invited"

  # ---------- Set-up started by the Portal Admin ----------

  @groupSetup @portalAdmin @todo @tc-HY-08 @tc-HY-35 @tc-HY-36 @tc-SAN-070
  Scenario: Portal Admin starts the set-up, cannot complete it and hands it to the Group Admin
    Given the Portal Admin is signed in
    And the Portal Admin opens Add New Employer Group
    And the Portal Admin selects the "Hybrid" group category
    When the Portal Admin enters valid details for a second Hybrid group
    And the Portal Admin clicks Start Group Set-Up
    Then the Hybrid set-up opens on step "Company Details"
    And the set-up stepper shows "Company Details", "Enrollment Dates" and "Member Census"
    When the Portal Admin completes Company Details and Enrollment Dates
    Then Member Census offers "Save and Send to Group" and "Previous" but not Complete Setup
    When the Portal Admin clicks Save and Send to Group
    Then the Group Admin of the second group receives the email "It's Time: Set Up Your Group Account Now"

  # ---------- Group created by an agent ----------

  @addGroup @principalAgent @todo @tc-GROUP_003 @tc-GROUP_010 @tc-HY-68
  Scenario: A principal agent creates a Hybrid group and sees it in their groups
    Given the agent from the test data is signed in
    When the agent opens Add New Employer Group
    And the agent enters valid details for an agent-created Hybrid group
    And the agent sends the group to the Group Admin
    Then the group success page confirms the new group and the invitation to the Group Admin
    And the agent sees the group in their groups with status "Pending"
