/*
 * Types a password into a field without it appearing in Playwright traces or reports: a normal fill() records the
 * value in the trace, and traces are uploaded as CI artifacts. The page fetches the value itself, once, by token.
 */
import { randomUUID } from 'crypto';
import { Page } from '@playwright/test';

const pending = new Map<string, string>();
const prepared = new WeakSet<Page>();

async function prepare(page: Page): Promise<void> {
  if (prepared.has(page)) return;
  await page.exposeBinding('__lstrustTakeSecret', (_source, token: string) => {
    const value = pending.get(token) ?? '';
    pending.delete(token);
    return value;
  });
  prepared.add(page);
}

export async function enterSecret(page: Page, selector: string, secret: string): Promise<void> {
  await prepare(page);
  const token = randomUUID();
  pending.set(token, secret);
  await page.waitForFunction((sel) => {
    const el = document.querySelector(sel) as HTMLElement | null;
    return !!el && el.offsetParent !== null;
  }, selector);
  await page.evaluate(async ([sel, t]) => {
    const el = document.querySelector(sel) as HTMLInputElement;
    const value: string = await (window as any).__lstrustTakeSecret(t);
    el.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.blur();
  }, [selector, token] as const);
  pending.delete(token);
}
