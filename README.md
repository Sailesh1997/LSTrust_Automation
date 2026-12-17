# LS Trust Portal – test automation

Automated tests for the LS Trust Portal (`https://dev-portal.lstrust.com`). They are written in Gherkin and run with Playwright and playwright-bdd.

The suite covers:
- **Producer Onboarding:** the Portal Admin adds an agent, then the agent activates the account and completes onboarding.
- **Group Onboarding (Hybrid):** the Portal Admin creates a group, then the Group Admin activates the account, completes set-up and uploads the census.
- **End-to-end onboarding:** the full chain, Producer → Agency → Group → Consumer.

Commands, tags, reports and CI are described in **[COMMANDS.md](COMMANDS.md)**.

## Quick start

Needs Node.js 22.2 or later (the project uses 24, see `.nvmrc`).

```powershell
npm ci
npx playwright install chromium
Copy-Item src/test/resources/env/dev.local.env.example src/test/resources/env/dev.local.env   # then fill in the values
npm run test:lstrust:smoke
```

Credentials are never stored in the repository. The same variable names are used everywhere:
- **Locally:** they live in `src/test/resources/env/dev.local.env`, which git ignores.
- **In GitHub Actions:** they come from repository secrets.

If one is missing, the run stops at the start and says which one. See *Credentials* in [COMMANDS.md](COMMANDS.md).

## Project structure

| Path | Contents |
|---|---|
| `src/test/features/lstrust/` | Gherkin feature files |
| `src/test/steps/lstrust/` | Step definitions |
| `src/test/pages/lstrust/` | Page objects |
| `src/test/support/lstrust/` | Credentials, mailbox (invitations and codes), test data, run state and the execution-summary reporter |
| `src/test/resources/test-data/lstrust/<env>/` | Test data for each environment |
| `src/test/resources/test-files/` | Files uploaded by the tests (W9, logo, census) |
| `src/test/resources/env/<env>.env` | Environment settings, with no secrets (default `dev`; choose with `$env:ENV`) |
| `src/main/` | Shared framework: base page, page registry, generic web steps and utilities |
| `playwright.config.ts` | Playwright and BDD configuration (project `lstrust`) |
| `.github/workflows/lstrust-tests.yml` | CI pipeline |

## Before you push

```powershell
npm run typecheck
npx bddgen
npx playwright test --project=lstrust --list
```
