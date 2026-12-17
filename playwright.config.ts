import { defineConfig, devices } from '@playwright/test';
import { cucumberReporter, defineBddConfig } from 'playwright-bdd'

// LS Trust Portal suite: business-language steps only (the generic web steps of src/main/websteps are not used, and
// their start-up is done by the LS Trust Before hook in common.steps.ts). Scenarios tagged @todo are not generated.
const testDir = defineBddConfig({
  features: 'src/test/features/lstrust/**/*.feature',
  steps: ['src/test/steps/lstrust/**/*.ts'],
  outputDir: '.features-gen/lstrust',
  featuresRoot: 'src/test/features/lstrust',
  tags: 'not @todo',
})

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
import dotenv from 'dotenv';
import path from 'path';
const envFile = process.env.ENV ? process.env.ENV : "dev";
console.log(`Using environment file: ${envFile}.env`);

dotenv.config({ path: path.resolve(__dirname, `src/test/resources/env/${envFile}.env`) });
// Optional, git-ignored overrides for local secrets (e.g. dev.local.env). CI passes these as environment variables.
dotenv.config({ path: path.resolve(__dirname, `src/test/resources/env/${envFile}.local.env`), override: true, quiet: true });

// One name per run (YYMMDD-HHmmss), used to make LS Trust test data (names, emails, NPNs) unique. It includes the year
// and the seconds, so it never repeats. Set LSTRUST_RUN_ID yourself to continue an earlier run.
if (!process.env.LSTRUST_RUN_ID) {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  process.env.LSTRUST_RUN_ID = `${p(d.getFullYear() % 100)}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  timeout: 100000, // total test timeout (default 30s)
  expect: {
    timeout: 10000, // assertion timeout
  },
  testDir,
  // Stops the run with a clear message when a credential is missing (local env file or GitHub secret).
  globalSetup: require.resolve('./src/test/support/lstrust/check-credentials.ts'),
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  // `--list` (used to count tests and by the CI check job) gets console output only: otherwise every reporter
  // would replace the last real run's reports with an empty run.
  reporter: process.argv.includes('--list') ? [['list']] : [
    ['list'],
    // On GitHub Actions: each failure is also shown as an error annotation at the top of the run's Summary page.
    ...(process.env.GITHUB_ACTIONS ? [['github'] as ['github']] : []),
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'reports/junit/results.xml' }],
    ['./src/test/support/lstrust/execution-summary-reporter.ts', { outputFile: 'reports/execution-summary.md' }],
    // Business-readable report: Feature > Scenario > Given/When/Then steps, with search by text or tag and the
    // evidence screenshots. Screenshots are kept as files next to the report; traces stay in the Playwright report.
    cucumberReporter('html', {
      outputFile: 'reports/cucumber-report/index.html',
      externalAttachments: true,
      skipAttachments: ['application/zip', 'video/webm'],
    }),
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: { mode: 'on', snapshots: false, screenshots: true, sources: true },
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'lstrust',
      testDir,
      fullyParallel: false,
      timeout: 300000,
      expect: { timeout: 20000 },
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.LSTRUST_BASE_URL,
        viewport: { width: 1440, height: 900 },
        testIdAttribute: 'data-cy',
        actionTimeout: 30000,
        navigationTimeout: 60000,
        // Keep the trace only for failed tests and record no video: passing tests carry their own evidence screenshots.
        trace: { mode: 'retain-on-failure', snapshots: false, screenshots: true, sources: true },
        video: 'off',
      },
    },
  ],
});
