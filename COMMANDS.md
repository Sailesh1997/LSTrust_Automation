# LS Trust Automation – Command Cheat Sheet

Quick reference for setting up and running the LS Trust Portal tests.
Commands are for **PowerShell** (VS Code terminal on Windows).

---

## 1. One-time setup

| Command | What it does |
|---|---|
| `npm ci` | Installs the exact package versions from `package-lock.json` (Playwright, playwright-bdd, TypeScript, dotenv). |
| `npx playwright install chromium` | Downloads the Chromium browser that Playwright drives. |

**Credentials:** the tests use the same six variable names on your machine and in GitHub:

| Variable | What it is |
|---|---|
| `PORTAL_ADMIN_EMAIL`, `PORTAL_ADMIN_PASSWORD` | Portal Admin login |
| `LSTRUST_QA_PASSWORD` | Password given to the accounts the tests create |
| `MAILBOX_USER`, `MAILBOX_APP_PASSWORD` | Gmail inbox for invitations and codes (Gmail **app password**) |
| `TEST_MAILBOX` | Optional. Inbox for the `+alias` emails; defaults to `PORTAL_ADMIN_EMAIL` |

- **Local:** run `Copy-Item src/test/resources/env/dev.local.env.example src/test/resources/env/dev.local.env`, then fill in the values. Git ignores `dev.local.env`, so it is never committed.
- **GitHub:** add the same names as repository secrets. See section 6.

If a value is missing, the run stops before any test starts and lists what is missing and where to add it.

> Optional on Windows: keep the mailbox login in Credential Manager under the name `LSQA_MAILBOX` instead of `MAILBOX_USER` / `MAILBOX_APP_PASSWORD`. You can also point `LSTRUST_CONFIG_FILE` in `dev.local.env` to an existing LS Trust config file.
>
> The mailbox is needed for invitations and one-time codes. If tests fail with `AUTHENTICATIONFAILED`, the Gmail app password has expired: create a new one and update it with
> `cmdkey /generic:LSQA_MAILBOX /user:<gmail address> /pass:<new app password>`

---

## 2. Run tests

| Command | What it does |
|---|---|
| `npm run test:lstrust` | Runs **all** LS Trust scenarios, one at a time (about 40 min). |
| `npm run test:lstrust:parallel` | Same, 2 feature files side by side. Only once this machine is allowlisted on the DEV firewall; otherwise DEV answers "403 Request blocked". |
| `npm run test:lstrust:smoke` | Runs only `@smoke` scenarios, the quick health check (the chained `@e2e` suite is left out). |
| `npm run test:regression` | Runs the full `@regression` suite (every automated scenario). |
| `npm run test:e2e` | Runs the **end-to-end chain**: Producer → Agency → Group → Consumer (`e2e-onboarding.feature`). |
| `npm run test:group-onboarding` | Runs only the Group Onboarding feature. |
| `npm run test:producer-onboarding` | Runs only the Producer Onboarding feature. |
| `npm run test:tag -- "@addGroup"` | Runs scenarios with any tag you pass (e.g. `@negative`, `@GRP-02`, `@tc-HY-05`). |
| `npm run test:tag -- "@addGroup\|@addAgent"` | Runs scenarios with **either** tag (`\|` means OR; `--grep` takes a regular expression). |
| `npm run test:lstrust -- --grep-invert "@negative"` | Runs everything **except** scenarios with that tag. |
| `npm run test:lstrust -- --headed` | Same run, but you can watch the browser. |
| `npm run test:lstrust -- --debug` | Opens the Playwright Inspector to step through a test. |
| `npm run test:lstrust -- -g "Mandatory fields are flagged"` | Runs one scenario by (part of) its name. |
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

Every scenario has its tags in the same order: **suite → feature → functionality → type → status → IDs**. The suite and feature tags sit on the `Feature:` line, so every scenario in the file inherits them.

```gherkin
@regression @producerOnboarding                         <- suite + feature (Feature line)
  @smoke @addAgent @negative @PROD-01 @tc-PJ-05          <- smoke? + functionality + type + requirement + test case
  Scenario: An NPN that already belongs to another agent is rejected
```

| Layer | Tags | Meaning |
|---|---|---|
| Suite | `@regression` | Full regression. Every feature has it, and it runs nightly. |
| | `@smoke` | Fast, critical subset. Runs on every pull request. |
| Feature | `@producerOnboarding`, `@groupOnboarding`, `@e2e` | One tag for each feature file. `@e2e` is the Producer → Agency → Group → Consumer chain. |
| Functionality | `@requestToOnboard`, `@addAgent`, `@activation`, `@agentOnboarding`, `@agentWebsite`, `@agentDetails`, `@agentSetup`, `@inviteAgency`, `@addGroup`, `@groupSetup`, `@census`, `@groupManagement`, `@consumerEnrollment`, `@notifications` | The part of the portal the scenario covers. Exactly one for each scenario. |
| Type | `@negative`, `@boundary` | Validation or error scenario / limit-value scenario. Scenarios with neither are positive (happy path). |
| Status | `@todo` | Written but not automated yet. **Never run.** |
| | `@fail` | Known product bug. Playwright expects the failure and flags the test once the bug is fixed. |
| | `@fixme` | Temporarily skipped (shown as Blocked). |
| IDs | `@PROD-01`, `@GRP-02`, `@GA-02`, `@CEN-02`, `@EML-01`, ... | Requirement / user-story ID. |
| | `@tc-XXX` | Manual test case ID. |

Combine tags with `--grep`, which takes a regular expression, for example `npm run test:tag -- "@census.*@negative"` or `npm run test:tag -- "@addAgent|@addGroup"`.

---

## 6. CI/CD (GitHub Actions)

The pipeline is defined in `.github/workflows/lstrust-tests.yml`.

| Trigger | What runs |
|---|---|
| Push to `main` or `qa/**` | Type check + BDD generation + test listing. Does not open a browser. |
| Pull request to `main` | Same checks, then the `@smoke` scenarios against DEV (without the `@e2e` chain). |
| Nightly (Mon–Fri, 02:30 UTC) | Full LS Trust regression. |
| Manual (**Actions → LS Trust Portal Tests → Run workflow**) | Choose the environment and an optional tag filter. `@smoke` runs the same set as a pull request; `@regression` or an empty filter runs every test. |

**One-time setup in GitHub:** go to **Settings → Secrets and variables → Actions** and add these secrets:
`PORTAL_ADMIN_EMAIL`, `PORTAL_ADMIN_PASSWORD`, `LSTRUST_QA_PASSWORD`, `MAILBOX_USER`, `MAILBOX_APP_PASSWORD` and, optionally, `TEST_MAILBOX`.

After each run, open the run page to see:
- the execution summary table on the run's **Summary** tab;
- **Artifacts** → `playwright-report-<n>` (download it, unzip it, then run `npx playwright show-report <folder>`) and `test-results-<n>` (traces + JUnit).
