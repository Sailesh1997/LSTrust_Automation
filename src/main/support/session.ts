import fs from 'fs';
import path from 'path';
import { Page } from '@playwright/test';
import { runId } from './run-data';

/** Browser sessions (cookies and localStorage) saved per user for the run, in reports/.auth. */

type SavedState = {
  cookies: Parameters<ReturnType<Page['context']>['addCookies']>[0];
  origins: { origin: string; localStorage: { name: string; value: string }[] }[];
};

function sessionDir(): string {
  return path.resolve(process.cwd(), 'reports/.auth', runId());
}

function sessionFile(user: string): string {
  return path.join(sessionDir(), `${user.toLowerCase().replace(/[^a-z0-9@.+-]/g, '_')}.json`);
}

export async function saveSession(page: Page, user: string): Promise<void> {
  fs.mkdirSync(sessionDir(), { recursive: true });
  await page.context().storageState({ path: sessionFile(user) });
}

/** Loads the saved session of the user; false when there is none. */
export async function restoreSession(page: Page, user: string): Promise<boolean> {
  const file = sessionFile(user);
  if (!fs.existsSync(file)) return false;
  const state: SavedState = JSON.parse(fs.readFileSync(file, 'utf-8'));
  await page.context().addCookies(state.cookies);
  for (const o of state.origins) {
    // localStorage needs a page of the site; robots.txt is the lightest one
    await page.goto(`${o.origin}/robots.txt`);
    await page.evaluate((items) => items.forEach((i) => localStorage.setItem(i.name, i.value)), o.localStorage);
  }
  return true;
}

export function clearSavedSessions(): void {
  fs.rmSync(sessionDir(), { recursive: true, force: true });
}
