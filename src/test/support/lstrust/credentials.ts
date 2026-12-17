import fs from 'fs';
import path from 'path';

/*
 * Credentials come from environment variables, the same names locally and in GitHub Actions:
 *   PORTAL_ADMIN_EMAIL, PORTAL_ADMIN_PASSWORD, LSTRUST_QA_PASSWORD, MAILBOX_USER, MAILBOX_APP_PASSWORD, TEST_MAILBOX (optional)
 * Locally they are loaded from src/test/resources/env/<ENV>.local.env (git-ignored; copy dev.local.env.example).
 * In GitHub Actions they come from the repository secrets.
 * Optional local fallback: a config file named by LSTRUST_CONFIG_FILE.
 */

export interface Credential {
  email: string;
  password: string;
}

let configLines: string[] | undefined;

function readConfig(): string[] {
  if (configLines) return configLines;
  const configured = process.env.LSTRUST_CONFIG_FILE;
  if (!configured) return (configLines = []);
  const file = path.resolve(process.cwd(), configured);
  if (!fs.existsSync(file)) {
    throw new Error(`LSTRUST_CONFIG_FILE points to "${file}", which does not exist. Fix the path or remove it and use the environment variables.`);
  }
  configLines = fs.readFileSync(file, 'utf-8').split(/\r?\n/);
  return configLines;
}

function labelledValue(label: RegExp): string | undefined {
  const line = readConfig().slice(0, 10).find((l) => label.test(l.trim()));
  if (!line) return undefined;
  const idx = line.lastIndexOf(' - ');
  return (idx >= 0 ? line.slice(idx + 3) : line.replace(label, '')).trim() || undefined;
}

export function portalAdmin(): Credential {
  const email = process.env.PORTAL_ADMIN_EMAIL || labelledValue(/^(email|username|user|login)/i);
  const password = process.env.PORTAL_ADMIN_PASSWORD || labelledValue(/^password/i);
  if (!email || !password) {
    throw new Error('PORTAL_ADMIN_EMAIL and PORTAL_ADMIN_PASSWORD are not set.');
  }
  return { email, password };
}

export function newAccountPassword(): string {
  if (process.env.LSTRUST_QA_PASSWORD) return process.env.LSTRUST_QA_PASSWORD;
  const rows = readConfig()
    .map((l) => l.split('|').map((c) => c.trim()))
    .filter((c) => c.length >= 4 && !c[0].startsWith('#') && c[2].includes('@') && c[3].length > 0);
  if (!rows.length) {
    throw new Error('LSTRUST_QA_PASSWORD is not set.');
  }
  return rows[0][3];
}

export function mailboxAlias(tag: string): string {
  // || not ??: GitHub Actions passes an optional secret that is not set as an empty string.
  const base = process.env.TEST_MAILBOX || portalAdmin().email;
  const [local, domain] = base.split('@');
  return `${local.split('+')[0]}+${tag}@${domain}`;
}
