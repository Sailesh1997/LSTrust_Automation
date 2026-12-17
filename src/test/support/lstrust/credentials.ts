/*
 * Credentials come from environment variables, the same names locally and in GitHub Actions:
 *   PORTAL_ADMIN_EMAIL, PORTAL_ADMIN_PASSWORD, LSTRUST_QA_PASSWORD, MAILBOX_USER, MAILBOX_APP_PASSWORD, TEST_MAILBOX (optional)
 * Locally they are loaded from src/test/resources/env/<ENV>.local.env (git-ignored; copy dev.local.env.example).
 * In GitHub Actions they come from the repository secrets.
 */

export interface Credential {
  email: string;
  password: string;
}

export function portalAdmin(): Credential {
  const email = process.env.PORTAL_ADMIN_EMAIL;
  const password = process.env.PORTAL_ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error('PORTAL_ADMIN_EMAIL and PORTAL_ADMIN_PASSWORD are not set.');
  }
  return { email, password };
}

export function newAccountPassword(): string {
  const password = process.env.LSTRUST_QA_PASSWORD;
  if (!password) throw new Error('LSTRUST_QA_PASSWORD is not set.');
  return password;
}

export function mailboxAlias(tag: string): string {
  // || not ??: GitHub Actions passes an optional secret that is not set as an empty string.
  const base = process.env.TEST_MAILBOX || portalAdmin().email;
  const [local, domain] = base.split('@');
  return `${local.split('+')[0]}+${tag}@${domain}`;
}
