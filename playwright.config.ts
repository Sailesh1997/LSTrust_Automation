import { defineConfig, devices } from '@playwright/test';
import { cucumberReporter, defineBddConfig } from 'playwright-bdd'

// LS Trust suite. Scenarios tagged @todo are not generated.
const testDir = defineBddConfig({
  features: 'src/test/features/lstrust/**/*.feature',
  steps: ['src/main/fixtures.ts', 'src/main/websteps/**/*.ts', 'src/test/steps/lstrust/**/*.ts'],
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

// Unique name per run (YYMMDD-HHmmss). Set RUN_ID to continue an earlier run.
if (!process.env.RUN_ID) {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  process.env.RUN_ID = process.env.LSTRUST_RUN_ID || `${p(d.getFullYear() % 100)}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}
process.env.LSTRUST_RUN_ID = process.env.RUN_ID;

// Password the Auditor changes to in My User Profile
if (process.env.LSTRUST_QA_PASSWORD && !process.env.LSTRUST_QA_NEW_PASSWORD) process.env.LSTRUST_QA_NEW_PASSWORD = `${process.env.LSTRUST_QA_PASSWORD}9`;

// Test dates and the browser use the portal's time zone, so "today" matches the portal on any machine
process.env.TZ = process.env.LSTRUST_TIMEZONE || 'America/New_York';

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  timeout: 100000, // total test timeout (default 30s)
  expect: {
    timeout: 10000, // assertion timeout
  },
  testDir,
  // Stops the run if a credential is missing
  globalSetup: require.resolve('./src/test/support/lstrust/check-credentials.ts'),
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only, once: a used invite link or code cannot be used again */
  retries: process.env.CI ? 1 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  // --list writes no reports, so the last run's reports are kept
  reporter: process.argv.includes('--list') ? [['list']] : [
    ['list'],
    // GitHub: failures also shown as annotations
    ...(process.env.GITHUB_ACTIONS ? [['github'] as ['github']] : []),
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'reports/junit/results.xml' }],
    ['./src/test/support/lstrust/execution-summary-reporter.ts', { outputFile: 'reports/execution-summary.md' }],
    // Business-readable BDD report
    cucumberReporter('html', {
      outputFile: 'reports/cucumber-report/index.html',
      externalAttachments: true,
      skipAttachments: ['application/zip', 'video/webm'],
    }),
    // Input for the chart report (npm run report:chart)
    cucumberReporter('json', {
      outputFile: 'reports/cucumber-json/report.json',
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
        timezoneId: process.env.TZ,
        testIdAttribute: 'data-cy',
        // For the Copy buttons
        permissions: ['clipboard-read', 'clipboard-write'],
        actionTimeout: 30000,
        navigationTimeout: 60000,
        // Trace only for the retry of a failed test on CI (recording every test slows the run), no video
        trace: { mode: 'on-first-retry', snapshots: false, screenshots: true, sources: true },
        video: 'off',
      },
    },
  ],
});
