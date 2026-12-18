/*
 * Credentials come from environment variables.
 * Local: src/test/resources/env/<ENV>.local.env (git-ignored). CI: GitHub secrets.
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
  // An unset optional GitHub secret comes as an empty string
  const base = process.env.TEST_MAILBOX || portalAdmin().email;
  const [local, domain] = base.split('@');
  return `${local.split('+')[0]}+${tag}@${domain}`;
}
