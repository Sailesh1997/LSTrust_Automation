# LS Trust Automation – Command Cheat Sheet

Quick reference for setting up and running the LS Trust Portal tests.
Commands are for **PowerShell** (VS Code terminal on Windows).

---

## 1. One-time setup

| Command | What it does |
|---|---|
| `npm ci` | Installs the exact package versions from `package-lock.json` (Playwright, playwright-bdd, TypeScript, dotenv). |
| `npx playwright install chromium` | Downloads the Chromium browser that Playwright drives. |

**Credentials:** the tests use the same variable names on your machine and in GitHub:

| Variable | What it is |
|---|---|
| `PORTAL_ADMIN_EMAIL`, `PORTAL_ADMIN_PASSWORD` | Portal Admin login |
| `LSTRUST_QA_PASSWORD` | Password given to the accounts the tests create |
| `MAILBOX_USER`, `MAILBOX_APP_PASSWORD` | Gmail inbox for invitations and codes (Gmail **app password**) |
| `TEST_MAILBOX` | Optional. Inbox for the `+alias` emails; defaults to `PORTAL_ADMIN_EMAIL` |
| `DEV_FIREWALL_HEADER` | Optional. `Header-Name: value` agreed with the DEV team so the DEV firewall does not rate-limit the tests (sent to the portal only). |

- **Local:** run `Copy-Item src/test/resources/env/dev.local.env.example src/test/resources/env/dev.local.env`, then fill in the values. Git ignores `dev.local.env`, so it is never committed.
- **GitHub:** add the same names as repository secrets. See section 6.

If a value is missing, the run stops before any test starts and lists what is missing and where to add it.

> The mailbox is needed for invitations and one-time codes. If tests fail with `AUTHENTICATIONFAILED`, the Gmail app password has expired: create a new one and update `MAILBOX_APP_PASSWORD` in `dev.local.env` (and the GitHub secret).

---

## 2. Run tests

| Command | What it does |
|---|---|
| `npm run test:lstrust` | Runs **all** LS Trust scenarios, one at a time (about 40 min). |
| `npm run test:lstrust:parallel` | Same, 2 feature files side by side. Only once this machine is allowlisted on the DEV firewall; otherwise DEV answers "403 Request blocked". |
| `npm run test:lstrust:smoke` | Runs the `@smoke` scenarios of Producer Onboarding, Proposals, Group Onboarding, Hybrid Group Account and Sanity, the quick health check (the end-to-end chain is left out). |
| `npm run test:regression` | Runs the full `@regression` suite (every automated scenario). |
| `npm run test:e2e` | Runs the **end-to-end chain**: Producer → Agency → Group → Consumer (`e2e-onboarding.feature`). |
| `npm run test:group-onboarding` | Runs only the Group Onboarding feature. |
| `npm run test:producer-onboarding` | Runs only the Producer Onboarding feature. |
| `npm run test:proposals` | Runs Producer Onboarding, then **Proposals**: the new agent builds a proposal (prospect, census, plans, rates, document) and sends it to the prospect. |
| `npm run test:sanity` | Runs the **Sanity** checks: each user signs in, sees their own menu, opens each menu page and their profile, and signs out. The agent, Group Admin and consumer come from the other features of the same run, so on its own only the sign-in page and Portal Admin checks run; add `LSTRUST_RUN_ID=<an earlier run>` to reuse that run's users. |
| `npm run test:tag -- "@groupAdmin"` | Runs everything a given user does (`@portalAdmin`, `@principalAgent`, `@groupAdmin`, `@employee`). |
| `npm run test:group-account` | Runs Group Onboarding, then **Hybrid Group Account**: the Group Admin checks the account page of the group set up in that run. |
| `npm run test:tag -- "@addGroup"` | Runs scenarios with any tag you pass (e.g. `@census`, `@tc-HY-05`). |
| `npm run test:tag -- "@addGroup\|@addAgent"` | Runs scenarios with **either** tag (`\|` means OR; `--grep` takes a regular expression). |
| `npm run test:lstrust -- --grep-invert "@census"` | Runs everything **except** scenarios with that tag. |
| `npm run test:lstrust -- --headed` | Same run, but you can watch the browser. |
| `npm run test:lstrust -- --debug` | Opens the Playwright Inspector to step through a test. |
| `npm run test:lstrust -- -g "Mandatory fields are flagged"` | Runs one scenario by (part of) its name. |
| `$env:LSTRUST_RUN_ID="261217-191230"; npm run test:lstrust -- -g "completes the Hybrid set-up"` | Re-runs one scenario as part of an earlier run, so it finds that run's agent or group. Every run gets a name (YYMMDD-HHmmss, shown at the top of the execution summary) that never repeats, and all data it creates carries it. Remove it with `Remove-Item Env:LSTRUST_RUN_ID`. |
| `$env:ENV="dev"; npm run test:lstrust` | Picks the environment file (`src/test/resources/env/<ENV>.env`). Default is `dev`. |
| `$env:EVIDENCE="viewport"; npm run test:lstrust` | Quicker run: evidence screenshots capture only the visible part of the page instead of the full page. Remove it with `Remove-Item Env:EVIDENCE`. |

> Every `test:*` script runs `bddgen` first, which turns the `.feature` files into Playwright tests.

---

## 3. Reports & debugging

| Command | What it does |
|---|---|
| `npm run report:bdd` | Opens the **business-readable report** (`reports/cucumber-report/`): Feature → Scenario → Given/When/Then steps, each marked passed or failed, with the evidence screenshots. Use the search box to find scenarios by text or tag (e.g. `@smoke`, `@tc-HY-05`, `Group Admin`). |
| `npm run report` | Opens the technical HTML report (`playwright-report/`) with screenshots and, for failed tests, the trace. |
| `npx playwright show-trace test-results/<folder>/trace.zip` | Opens the step-by-step trace for one test. |
| `reports/execution-summary.md` | Short table from the last run: Passed, Failed, Known bug (`@fail` that failed as expected) and Blocked. In VS Code, open it and press `Ctrl+Shift+V` to see it as a table. |
| `reports/junit/results.xml` | JUnit results file (used by CI). |

> Each run replaces all reports with its own results, so they always show the latest run only. Listing tests (`--list`) does not touch them.

---

## 4. Checks before you push

| Command | What it does |
|---|---|
| `npm run typecheck` | Compiles the TypeScript without running anything. It catches typos and type errors. |
| `npx bddgen` | Checks that every Gherkin step has a step definition. |
| `npx playwright test --project=lstrust --list` | Lists the tests that would run, without opening a browser. |

---

## 5. Tags used in the feature files

Each scenario carries only these tags, in this order: **`@smoke` → `@regression` → functionality → `@tc-…`**. `@regression` sits on the `Feature:` line, so every scenario in the file inherits it.

```gherkin
@regression                                  <- on the Feature line: every scenario is in the regression
  @smoke @addAgent @portalAdmin @tc-HOS-01   <- smoke? + functionality + user + manual test case
  Scenario: Add Agent page shows the onboarding steps, every field and the actions
```

| Tag | Meaning |
|---|---|
| `@smoke` | Fast, critical subset. Runs on every pull request. |
| `@regression` | Full regression: every automated scenario. Runs nightly. |
| Functionality: `@requestToOnboard`, `@addAgent`, `@activation`, `@agentOnboarding`, `@agentWebsite`, `@agentDetails`, `@agentSetup`, `@inviteAgency`, `@addGroup`, `@groupSetup`, `@census`, `@groupManagement`, `@consumerEnrollment`, `@notifications`, `@groupAccount`, `@proposalList`, `@prospectDetails`, `@proposalCensus`, `@plansToQuote`, `@ratesAndPricing`, `@proposalDocument`, `@reviewAndSend`, `@sendProposal`, `@proposalDetails`, `@sanity` | The part of the portal the scenario covers. Exactly one for each scenario. |
| User: `@portalAdmin`, `@principalAgent`, `@groupAdmin`, `@employee`, `@visitor`, `@prospect` | Who the scenario runs as: the user signed in, or whose email is checked. `@employee` is the consumer or member enrolling, `@visitor` someone not signed in (public pages, the sign-in page), `@prospect` the prospect who receives an agent's proposal. A scenario where two users act carries both. |
| `@tc-XXX` | Manual test case ID(s) the scenario automates. The end-to-end scenarios have none. |

Three status tags change how a scenario runs, so they stay where they apply (between the functionality tag and the test case IDs):

| Tag | Meaning |
|---|---|
| `@todo` | Written but not automated yet. **Never run** (without it, the run would stop on the missing steps). |
| `@fail` | Known product bug. Playwright expects the failure (reported as *Known bug*) and flags the test once the bug is fixed. Put a comment above it naming the bug. The scenarios of today's open bugs are commented out in the feature files (search for "Commented out until the bug is fixed"), so the regression stays green; once a bug is fixed, uncomment its scenario and drop `@fail`. |
| `@fixme` | Temporarily skipped (shown as Blocked). |

To run one feature, name its file instead of a tag: `npx playwright test group-onboarding --project=lstrust` (or `npm run test:group-onboarding`, `test:producer-onboarding`, `test:e2e`).

Proposals and Hybrid Group Account continue the agent and the group made by Producer and Group Onboarding in the same run, so run them together with that feature (`test:proposals`, `test:group-account`). Run on their own, their scenarios are reported as Blocked.

Combine tags with `--grep`, which takes a regular expression, for example `npm run test:tag -- "@smoke.*@census"` or `npm run test:tag -- "@addAgent|@addGroup"`.

---

## 6. CI/CD (GitHub Actions)

The pipeline is defined in `.github/workflows/lstrust-tests.yml`.

| Trigger | What runs |
|---|---|
| Push to `main` or `qa/**` | Type check + BDD generation + test listing. Does not open a browser. |
| Pull request to `main` | Same checks, then the `@smoke` scenarios of Producer and Group Onboarding against DEV (without the end-to-end chain). |
| Nightly (Mon–Fri, 02:30 UTC) | Full LS Trust regression. |
| Manual (**Actions → LS Trust Portal Tests → Run workflow**) | Choose the environment, a feature file (or all) and an optional tag filter. `@smoke` on all features runs the same set as a pull request; `@regression` or an empty filter runs every test of the chosen feature. |

**One-time setup in GitHub:** go to **Settings → Secrets and variables → Actions** and add these secrets:
`PORTAL_ADMIN_EMAIL`, `PORTAL_ADMIN_PASSWORD`, `LSTRUST_QA_PASSWORD`, `MAILBOX_USER`, `MAILBOX_APP_PASSWORD` and, optionally, `TEST_MAILBOX` and `DEV_FIREWALL_HEADER`.

After each run, open the run page to see:
- the execution summary table on the run's **Summary** tab, and under it **Failure details**: for each failed test, the Given/When/Then step that failed and the full error of every attempt (click a test to unfold it);
- each failure as a red annotation at the top of the **Summary** tab;
- **Artifacts** → `playwright-report-<n>` (download it, unzip it, then run `npx playwright show-report <folder>`) and `test-results-<n>` (traces + JUnit).
