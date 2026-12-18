import fs from 'fs';
import path from 'path';
import { Page } from '@playwright/test';
import { sessionDir } from './test-data';

/**
 * Reuses a user's session (cookies + localStorage) within a run and feature.
 * Saved in reports/.auth (git-ignored).
 */

type SavedState = {
  cookies: Parameters<ReturnType<Page['context']>['addCookies']>[0];
  origins: { origin: string; localStorage: { name: string; value: string }[] }[];
};

function sessionFile(email: string): string {
  return path.join(sessionDir(), `${email.toLowerCase().replace(/[^a-z0-9@.+-]/g, '_')}.json`);
}

export async function saveSession(page: Page, email: string): Promise<void> {
  const file = sessionFile(email);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.context().storageState({ path: file });
}

/** Loads the saved session into the page; returns false when there is none. The caller checks it still works. */
export async function restoreSession(page: Page, email: string): Promise<boolean> {
  const file = sessionFile(email);
  if (!fs.existsSync(file)) return false;
  const state: SavedState = JSON.parse(fs.readFileSync(file, 'utf-8'));
  await page.context().addCookies(state.cookies);
  for (const o of state.origins) {
    // localStorage needs a portal page; robots.txt is the lightest one
    if (!page.url().startsWith(o.origin)) await page.goto(`${o.origin}/robots.txt`);
    await page.evaluate((items) => items.forEach((i) => localStorage.setItem(i.name, i.value)), o.localStorage);
  }
  return true;
}

export function forgetSession(email: string): void {
  fs.rmSync(sessionFile(email), { force: true });
}
