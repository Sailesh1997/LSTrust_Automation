import { newAccountPassword, portalAdmin } from './credentials';
import { mailboxLogin } from './mailbox';

/**
 * Playwright global setup: stops the run before any test starts when a credential is missing, with a message
 * that says where to add it (local env file or GitHub secret). Never prints the values.
 */
export default async function checkCredentials(): Promise<void> {
  const problems: string[] = [];
  const check = (what: string, read: () => unknown) => {
    try {
      read();
    } catch (e) {
      problems.push(`  - ${what}: ${(e as Error).message}`);
    }
  };
  check('Portal Admin', portalAdmin);
  check('Password for new test accounts', newAccountPassword);
  check('Test mailbox', mailboxLogin);
  if (!problems.length) return;

  const env = process.env.ENV ?? 'dev';
  const fix = process.env.GITHUB_ACTIONS
    ? 'Add the missing values as repository secrets: Settings > Secrets and variables > Actions.'
    : `Copy src/test/resources/env/dev.local.env.example to src/test/resources/env/${env}.local.env and fill in the missing values.`;
  throw new Error(`LS Trust credentials are missing:\n${problems.join('\n')}\n${fix}`);
}
