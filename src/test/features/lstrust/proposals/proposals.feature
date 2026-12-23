@regression @proposals
Feature: Proposals - an agent quotes a prospective group
  Agent from Producer Onboarding creates a proposal in six steps and sends it to the prospect.
  Runs after Producer Onboarding.

  Background:
    Given "producer-onboarding.agentOnboarded" was stored earlier in this run
    And the browser is on the "LS Trust Login Page"
    And whenever "WELCOME DIALOG CLOSE BUTTON" appears, "WELCOME DIALOG CLOSE BUTTON" is clicked
    And "{data:producer-onboarding.agentEmail}" signs in at "/login" with the password from "LSTRUST_QA_PASSWORD"
    And the browser is on the "Portal Shell"
    And "Principal Agent" is displayed in "USER ROLE"

  # ---------- Proposals list ----------

  @smoke @principalAgent
  Scenario: A newly onboarded agent has no proposals yet
    Given "proposals.proposalId" has not been stored yet in this run
    When the browser opens "/proposals"
    And the browser is on the "Proposal List Page"
    Then "EMPTY MESSAGE" is visible
    And "STATUS FILTER CHIP" is visible
    And "AGENT FILTER CHIP" is visible
    And "CREATE PROPOSAL BUTTON" is enabled

  # ---------- Step 1: Prospect Details ----------

  @principalAgent
  Scenario: Prospect Details cannot continue with the required fields empty
    When the browser opens "/proposals/prospect-details"
    And the browser is on the "Prospect Details Page"
    And "NEXT BUTTON" is clicked
    Then each element displays its text:
      | element                        | text     |
      | EFFECTIVE DATE ERROR           | Required |
      | GROUP NAME ERROR               | Required |
      | CITY ERROR                     | Required |
      | ZIP CODE ERROR                 | Required |
      | ELIGIBLE EMPLOYEE COUNT ERROR  | Required |
      | CONTACT FIRST NAME ERROR       | Required |
      | CONTACT LAST NAME ERROR        | Required |
      | CONTACT EMAIL ERROR            | Required |
      | PROPOSAL NAME ERROR            | Required |
      | VALID UNTIL ERROR              | Required |
    And the page URL contains "/proposals/prospect-details"

  @principalAgent
  Scenario: The address suggestion fills in the city, state and ZIP code, and Valid Until follows the effective date
    When the browser opens "/proposals/prospect-details"
    And the browser is on the "Prospect Details Page"
    And "410 Abercorn St" is entered in "ADDRESS INPUT"
    And the item "410 Abercorn Street, Savannah, GA, USA" is clicked in the list "ADDRESS SUGGESTIONS"
    Then "CITY INPUT" has the value "Savannah"
    And "STATE VALUE" has the value "GA"
    And "ZIP CODE INPUT" has the value "31401"
    When "{FIRST_OF_MONTH+2}" is entered in "EFFECTIVE DATE INPUT"
    And the key "Tab" is pressed in "EFFECTIVE DATE INPUT"
    And the value of "EFFECTIVE DATE INPUT" is stored as "proposals.requestedEffectiveDate"
    Then "VALID UNTIL INPUT" has the value "{data:proposals.requestedEffectiveDate+30}"

  @smoke @principalAgent
  Scenario: The agent saves the prospect details and moves on to Employee Census
    Given "proposals.proposalId" has not been stored yet in this run
    When the browser opens "/proposals/prospect-details"
    And the browser is on the "Prospect Details Page"
    And "{FIRST_OF_MONTH+2}" is entered in "EFFECTIVE DATE INPUT"
    And the key "Tab" is pressed in "EFFECTIVE DATE INPUT"
    And the value of "EFFECTIVE DATE INPUT" is stored as "proposals.effectiveDate"
    And "Seabreeze Pediatrics {RUN}" is entered in "GROUP NAME INPUT"
    And "410 Abercorn St" is entered in "ADDRESS INPUT"
    And the item "410 Abercorn Street, Savannah, GA, USA" is clicked in the list "ADDRESS SUGGESTIONS"
    And "ZIP CODE INPUT" has the value "31401"
    And these values are entered:
      | element                       | value                               |
      | INDUSTRY INPUT                | Healthcare                          |
      | ELIGIBLE EMPLOYEE COUNT INPUT | 12                                  |
      | CONTACT FIRST NAME INPUT      | Paula                               |
      | CONTACT LAST NAME INPUT       | Prescott                            |
      | CONTACT TITLE INPUT           | Practice Manager                    |
      | CONTACT EMAIL INPUT           | {EMAIL:prospect{RUN}}               |
      | CONTACT PHONE INPUT           | 9125550111                          |
      | PROPOSAL NAME INPUT           | Seabreeze Pediatrics {RUN} Proposal |
    And "VALID UNTIL INPUT" has the value "{data:proposals.effectiveDate+30}"
    And "NEXT BUTTON" is clicked
    Then "SAVED MESSAGE" is visible
    And the browser is on the "Proposal Census Page"
    And the page URL contains "/proposals/employee-census/"
    And the last part of the page URL is stored as "proposals.proposalId"
    And "Seabreeze Pediatrics {RUN}" is contained in the text of "PROSPECT BANNER"

  @principalAgent
  Scenario: A second prospect with the same name is refused for the same agent
    Given "proposals.proposalId" was stored earlier in this run
    When the browser opens "/proposals/prospect-details"
    And the browser is on the "Prospect Details Page"
    And "{data:proposals.effectiveDate}" is entered in "EFFECTIVE DATE INPUT"
    And the key "Tab" is pressed in "EFFECTIVE DATE INPUT"
    And "Seabreeze Pediatrics {RUN}" is entered in "GROUP NAME INPUT"
    And "410 Abercorn St" is entered in "ADDRESS INPUT"
    And the item "410 Abercorn Street, Savannah, GA, USA" is clicked in the list "ADDRESS SUGGESTIONS"
    And "ZIP CODE INPUT" has the value "31401"
    And these values are entered:
      | element                       | value                               |
      | ELIGIBLE EMPLOYEE COUNT INPUT | 12                                  |
      | CONTACT FIRST NAME INPUT      | Paula                               |
      | CONTACT LAST NAME INPUT       | Prescott                            |
      | CONTACT EMAIL INPUT           | {EMAIL:prospect{RUN}}               |
      | PROPOSAL NAME INPUT           | Seabreeze Pediatrics {RUN} Proposal |
    And "NEXT BUTTON" is clicked
    Then "REVIEW MESSAGE" is visible
    And the page shows the text "A prospect named Seabreeze Pediatrics {RUN} already exists for this agent"
    And the page URL contains "/proposals/prospect-details"

  # ---------- Step 2: Employee Census ----------

  @principalAgent
  Scenario: Employee Census asks how to add the employees before it can continue
    Given "proposals.proposalId" was stored earlier in this run
    And "proposals.censusReady" has not been stored yet in this run
    When the browser opens "/proposals/employee-census/{data:proposals.proposalId}"
    And the browser is on the "Proposal Census Page"
    Then "UPLOAD CENSUS OPTION" is visible
    And "MANUAL ENTRY OPTION" is visible
    And "NEXT BUTTON" is disabled

  @smoke @principalAgent
  Scenario: The agent adds the employees one by one
    Given "proposals.proposalId" was stored earlier in this run
    And "proposals.censusReady" has not been stored yet in this run
    When the browser opens "/proposals/employee-census/{data:proposals.proposalId}"
    And the browser is on the "Proposal Census Page"
    And "MANUAL ENTRY OPTION" is clicked
    # Owen Hartley, with a spouse and one child
    And "ADD EMPLOYEE BUTTON" is clicked
    And "Owen" is entered in "FIRST NAME INPUT"
    And "Hartley" is entered in "LAST NAME INPUT"
    And "04/12/1985" is entered in "DATE OF BIRTH INPUT"
    And "DIALOG TITLE" is clicked
    And "Male" is typed and chosen in "SEX DROPDOWN"
    And "31401" is entered in "ZIP CODE INPUT"
    And "Georgia" is typed and chosen in "STATE DROPDOWN"
    And "Yes" is typed and chosen in "SPOUSE INCLUDED DROPDOWN"
    And "06/20/1987" is entered in "SPOUSE DATE OF BIRTH INPUT"
    And "DIALOG TITLE" is clicked
    And "Female" is typed and chosen in "SPOUSE SEX DROPDOWN"
    And "1" is entered in "CHILDREN INPUT"
    And "SAVE EMPLOYEE BUTTON" is clicked
    And "DIALOG" is not visible
    # Iris Calloway, on her own
    And "ADD EMPLOYEE BUTTON" is clicked
    And "Iris" is entered in "FIRST NAME INPUT"
    And "Calloway" is entered in "LAST NAME INPUT"
    And "09/03/1992" is entered in "DATE OF BIRTH INPUT"
    And "DIALOG TITLE" is clicked
    And "Female" is typed and chosen in "SEX DROPDOWN"
    And "31401" is entered in "ZIP CODE INPUT"
    And "Georgia" is typed and chosen in "STATE DROPDOWN"
    And "0" is entered in "CHILDREN INPUT"
    And "SAVE EMPLOYEE BUTTON" is clicked
    And "DIALOG" is not visible
    Then the item of "CENSUS ROWS" with the text "Hartley, Owen" contains "04/12/1985"
    And the item of "CENSUS ROWS" with the text "Hartley, Owen" contains "Male"
    And the item of "CENSUS ROWS" with the text "Hartley, Owen" contains "31401"
    And the item of "CENSUS ROWS" with the text "Hartley, Owen" contains "GA"
    And the item of "CENSUS ROWS" with the text "Hartley, Owen" contains "Yes"
    And the item of "CENSUS ROWS" with the text "Hartley, Owen" contains "1"
    And the item of "CENSUS ROWS" with the text "Calloway, Iris" contains "09/03/1992"
    And the item of "CENSUS ROWS" with the text "Calloway, Iris" contains "Female"
    And the item of "CENSUS ROWS" with the text "Calloway, Iris" contains "31401"
    And the item of "CENSUS ROWS" with the text "Calloway, Iris" contains "GA"
    And the item of "CENSUS ROWS" with the text "Calloway, Iris" contains "No"
    And the item of "CENSUS ROWS" with the text "Calloway, Iris" contains "0"
    And "2 employees" is displayed in "EMPLOYEE COUNT"
    And "ALL READY" is visible
    And "true" is stored as "proposals.censusReady"
    When "NEXT BUTTON" is clicked
    Then the browser is on the "Plans To Quote Page"
    And the page URL contains "/proposals/plans-to-quote/"
    And "Seabreeze Pediatrics {RUN}" is contained in the text of "PROSPECT BANNER"

  # ---------- Step 3: Plans to Quote ----------

  @principalAgent
  Scenario: Plans to Quote needs at least one major medical bundle
    Given "proposals.censusReady" was stored earlier in this run
    And "proposals.bundlesPicked" has not been stored yet in this run
    When the browser opens "/proposals/plans-to-quote/{data:proposals.proposalId}"
    And the browser is on the "Plans To Quote Page"
    Then "CLEAR ALL BUTTON" is disabled
    When "NEXT BUTTON" is clicked
    Then "REVIEW MESSAGE" is visible
    And "BUNDLE REQUIRED MESSAGE" is visible
    And the page URL contains "/proposals/plans-to-quote"

  @smoke @principalAgent
  Scenario: The agent picks two bundles for the prospect to compare
    Given "proposals.censusReady" was stored earlier in this run
    And "proposals.bundlesPicked" has not been stored yet in this run
    When the browser opens "/proposals/plans-to-quote/{data:proposals.proposalId}"
    And the browser is on the "Plans To Quote Page"
    And "BUNDLE TOGGLE" is clicked in the item of "BUNDLES" with the text "Cigna Essential Care"
    And "BUNDLE TOGGLE" is clicked in the item of "BUNDLES" with the text "Base MEC"
    Then "2 bundles and 0 plans selected" is contained in the text of "SELECTION SUMMARY"
    And "true" is stored as "proposals.bundlesPicked"
    When "NEXT BUTTON" is clicked
    Then the browser is on the "Rates And Pricing Page"
    And the page URL contains "/proposals/rates-and-pricing/"
    And "Seabreeze Pediatrics {RUN}" is contained in the text of "PROSPECT BANNER"

  # ---------- Step 4: Rates & Pricing ----------

  @smoke @principalAgent
  Scenario: Molli Health prices every employee and the lowest-cost bundle is shown
    Given "proposals.bundlesPicked" was stored earlier in this run
    When the browser opens "/proposals/rates-and-pricing/{data:proposals.proposalId}"
    And the browser is on the "Rates And Pricing Page"
    # Molli Health prices one member at a time and the page asks only twice, so it is reloaded until done
    And the page is refreshed until "RATES RETRIEVED" is visible
    Then "2 members priced by Molli Health" is displayed in "MEMBERS PRICED"
    And the number of "PRICED BUNDLES" is 2
    And the item of "PRICED BUNDLES" with the text "Cigna Essential Care" contains "$"
    And the item of "PRICED BUNDLES" with the text "Base MEC" contains "$"
    And "LOWEST COST CARD" contains a number
    And the part of the text of "LOWEST COST CARD" matching "\$[\d,]+\.\d{2}" is stored as "proposals.lowestMonthlyTotal"
    And "BY PLAN TAB" is visible
    And "BY MEMBER TAB" is visible
    And "VOLUNTARY TAB" is visible
    When "NEXT BUTTON" is clicked
    Then the browser is on the "Proposal Document Page"
    And the page URL contains "/proposals/proposal-document/"

  # Known bug: Rates & Pricing asks for the rates only twice; if Molli Health takes longer, "0 of N members priced" stays until a reload
  # @principalAgent @fail
  # Scenario: Rates & Pricing shows the rates once Molli Health has priced every employee, without a reload
  #   (open Rates & Pricing right after picking the bundles, while Molli Health is still pricing)
  #   Then "RATES RETRIEVED" is visible

  # ---------- Step 5: Proposal Document ----------

  @principalAgent
  Scenario: The proposal document starts with every section and the agent's contact details
    Given "proposals.lowestMonthlyTotal" was stored earlier in this run
    And "proposals.filesCreated" has not been stored yet in this run
    When the browser opens "/proposals/proposal-document/{data:proposals.proposalId}"
    And the browser is on the "Proposal Document Page"
    Then "LS TRUST TEMPLATE" is marked as selected
    And the page shows these texts:
      | text                       |
      | Cover                      |
      | Your Options at a Glance   |
      | Bundle Details             |
      | Bundle Pricing by Member   |
      | Major Medical Plan Designs |
      | Monthly Pricing by Member  |
      | MEC Plan Designs           |
      | Member Programs            |
      | Voluntary Benefits         |
      | Why L&S Trust              |
      | Next Steps                 |
    And the number of "UNCHECKED BOXES" is 0
    And "Seabreeze Pediatrics {RUN}" is contained in the value of "COVER MESSAGE"
    And "CONTACT NAME INPUT" has the value "Clara Mendes"
    And "CONTACT EMAIL INPUT" has the value "{data:producer-onboarding.agentEmail}"
    And "PDF FILE" is marked as selected
    And "POWER POINT FILE" is marked as selected
    And "LOCK NOTE" is visible
    And the following texts are displayed in "COVER PREVIEW":
      | text                                              |
      | Seabreeze Pediatrics {RUN}                        |
      | 2 employees on the census, 2 quoted               |
      | {data:proposals.effectiveDate\|MMMM D, YYYY}      |

  @smoke @principalAgent
  Scenario: Creating the proposal files opens Review & Send
    Given "proposals.lowestMonthlyTotal" was stored earlier in this run
    And "proposals.filesCreated" has not been stored yet in this run
    When the browser opens "/proposals/proposal-document/{data:proposals.proposalId}"
    And the browser is on the "Proposal Document Page"
    And "true" is stored as "proposals.filesCreated"
    And "NEXT BUTTON" is clicked
    Then the browser is on the "Review And Send Page"
    And the page URL contains "/proposals/review-and-send/"
    And "Seabreeze Pediatrics {RUN}" is contained in the text of "PROSPECT BANNER"

  # ---------- Step 6: Review & Send ----------

  @principalAgent
  Scenario: Review & Send sums up the proposal and prepares the email to the prospect
    Given "proposals.filesCreated" was stored earlier in this run
    And "proposals.sentAt" has not been stored yet in this run
    When the browser opens "/proposals/review-and-send/{data:proposals.proposalId}"
    And the browser is on the "Review And Send Page"
    Then each element contains its text:
      | element                | text                                                                      |
      | SUMMARY PROSPECT       | Seabreeze Pediatrics {RUN}                                                |
      | SUMMARY EFFECTIVE DATE | {data:proposals.effectiveDate}                                            |
      | SUMMARY VALID UNTIL    | {data:proposals.effectiveDate+30}                                         |
      | SUMMARY MEMBERS QUOTED | 2 of 2                                                                    |
      | SUMMARY GROUP TOTAL    | {data:proposals.lowestMonthlyTotal} / month                               |
      | SUMMARY TEMPLATE       | L&S Trust                                                                 |
      | PDF FILE               | Seabreeze Pediatrics {RUN} – L&S Trust Proposal – {data:proposals.effectiveDate\|MMM YYYY}.pdf  |
      | POWER POINT FILE       | Seabreeze Pediatrics {RUN} – L&S Trust Proposal – {data:proposals.effectiveDate\|MMM YYYY}.pptx |
      | TO CHIPS               | {EMAIL:prospect{RUN}}                                                     |
      | CC CHIPS               | {data:producer-onboarding.agentEmail}                                     |
    And the number of "TO CHIPS" is 1
    And the number of "CC CHIPS" is 1
    And "Hi Paula," is contained in the value of "MESSAGE INPUT"
    And "SUBJECT INPUT" has the value "Your L&S Trust benefits proposal for {data:proposals.effectiveDate|MMMM D, YYYY}"
    And "ATTACH PDF" is marked as selected
    And "ATTACH POWER POINT" is marked as selected
    And "NOTHING SENT YET" is visible

  @principalAgent
  Scenario: A proposal whose files are created is listed as Generated
    Given "proposals.filesCreated" was stored earlier in this run
    And "proposals.sentAt" has not been stored yet in this run
    When the browser opens "/proposals"
    And the browser is on the "Proposal List Page"
    Then the number of "PROPOSAL ROWS" is 1
    And the item of "PROPOSAL ROWS" with the text "Seabreeze Pediatrics {RUN} Proposal" contains "GENERATED"
    And the item of "PROPOSAL ROWS" with the text "Seabreeze Pediatrics {RUN} Proposal" contains "{data:proposals.effectiveDate}"
    And the item of "PROPOSAL ROWS" with the text "Seabreeze Pediatrics {RUN} Proposal" contains "2"
    And the item of "PROPOSAL ROWS" with the text "Seabreeze Pediatrics {RUN} Proposal" contains "{data:proposals.lowestMonthlyTotal}"
    And the item of "PROPOSAL ROWS" with the text "Seabreeze Pediatrics {RUN} Proposal" contains "{data:proposals.effectiveDate+30}"

  @smoke @principalAgent
  Scenario: The agent sends the proposal to the prospect
    Given "proposals.filesCreated" was stored earlier in this run
    And "proposals.sentAt" has not been stored yet in this run
    When the browser opens "/proposals/review-and-send/{data:proposals.proposalId}"
    And the browser is on the "Review And Send Page"
    And "{DATE+0}" is stored as "proposals.sentAt"
    And "SEND PROPOSAL BUTTON" is clicked
    Then the page URL contains "/proposals/sent/"
    And "Proposal Sent" is contained in the text of "SENT HEADING"
    And "Paula Prescott at Seabreeze Pediatrics {RUN} will get an email with the proposal PDF and PowerPoint attached." is contained in the text of "SENT HEADING"

  @prospect
  Scenario: The prospect receives the proposal with the PDF and PowerPoint attached
    Given "proposals.sentAt" was stored earlier in this run
    Then an email with the subject "Your L&S Trust benefits proposal for {data:proposals.effectiveDate|MMMM D, YYYY}" is received by "{EMAIL:prospect{RUN}}"
    And the email with the subject "Your L&S Trust benefits proposal for {data:proposals.effectiveDate|MMMM D, YYYY}" to "{EMAIL:prospect{RUN}}" contains "Hi Paula,"
    And the email with the subject "Your L&S Trust benefits proposal for {data:proposals.effectiveDate|MMMM D, YYYY}" to "{EMAIL:prospect{RUN}}" has these attachments:
      | file  |
      | .pdf  |
      | .pptx |

  # ---------- After sending ----------

  @principalAgent
  Scenario: The sent proposal is listed as Sent with its actions
    Given "proposals.sentAt" was stored earlier in this run
    When the browser opens "/proposals"
    And the browser is on the "Proposal List Page"
    Then the item of "PROPOSAL ROWS" with the text "Seabreeze Pediatrics {RUN} Proposal" contains "SENT"
    And the item of "PROPOSAL ROWS" with the text "Seabreeze Pediatrics {RUN} Proposal" contains "{data:proposals.effectiveDate}"
    And the item of "PROPOSAL ROWS" with the text "Seabreeze Pediatrics {RUN} Proposal" contains "2"
    And the item of "PROPOSAL ROWS" with the text "Seabreeze Pediatrics {RUN} Proposal" contains "{data:proposals.lowestMonthlyTotal}"
    And the item of "PROPOSAL ROWS" with the text "Seabreeze Pediatrics {RUN} Proposal" contains "{data:proposals.effectiveDate+30}"
    When "ROW ACTIONS BUTTON" is clicked in the item of "PROPOSAL ROWS" with the text "Seabreeze Pediatrics {RUN} Proposal"
    Then the page shows these texts:
      | text                |
      | View Proposal       |
      | Edit                |
      | Download PDF        |
      | Download PowerPoint |
      | Archive             |

  @principalAgent
  Scenario: Proposal Details show the proposal, its version and the email sent
    Given "proposals.sentAt" was stored earlier in this run
    When the browser opens "/proposals/view/{data:proposals.proposalId}"
    And the browser is on the "Proposal Details Page"
    Then "Seabreeze Pediatrics {RUN}" is contained in the text of "GROUP NAME"
    And "SENT" is displayed in "STATUS"
    And "{data:proposals.effectiveDate}" is contained in the text of "EFFECTIVE"
    And "Version 1" is contained in the text of "VERSION"
    And "DOWNLOAD PDF BUTTON" is visible
    And "DOWNLOAD POWER POINT BUTTON" is visible
    And "EDIT AND REQUOTE BUTTON" is visible
    And each element contains its text:
      | element                     | text                                |
      | AGENT DETAIL                | Clara Mendes                        |
      | AGENCY DETAIL               | Mendes Benefit Partners             |
      | PROPOSAL NUMBER DETAIL      | PR                                  |
      | PROSPECT CONTACT DETAIL     | Paula Prescott                      |
      | EFFECTIVE DATE DETAIL       | {data:proposals.effectiveDate}      |
      | VALID UNTIL DETAIL          | {data:proposals.effectiveDate+30}   |
      | MEMBERS QUOTED DETAIL       | 2                                   |
      | LOWEST MONTHLY TOTAL DETAIL | {data:proposals.lowestMonthlyTotal} |
    And "PROPOSAL NUMBER DETAIL" contains a number
    And the following texts are displayed in "FIRST EMAIL":
      | text                                                                                 |
      | Your L&S Trust benefits proposal for {data:proposals.effectiveDate\|MMMM D, YYYY}    |
      | {EMAIL:prospect{RUN}}                                                                |
      | {data:producer-onboarding.agentEmail}                                                |
      | PDF                                                                                  |
      | PowerPoint                                                                           |
