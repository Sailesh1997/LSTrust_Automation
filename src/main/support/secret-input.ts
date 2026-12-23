import { randomUUID } from 'crypto';
import { Locator, Page } from '@playwright/test';

/** Fills a field without the value showing in the report or the trace (for passwords). */

const pending = new Map<string, string>();
const prepared = new WeakSet<Page>();

export async function enterSecret(input: Locator, secret: string): Promise<void> {
  const page = input.page();
  if (!prepared.has(page)) {
    await page.exposeBinding('__takeSecret', (_source, token: string) => {
      const value = pending.get(token) ?? '';
      pending.delete(token);
      return value;
    });
    prepared.add(page);
  }
  const token = randomUUID();
  pending.set(token, secret);
  await input.waitFor();
  await input.evaluate(async (el: HTMLInputElement, t: string) => {
    const value: string = await (window as any).__takeSecret(t);
    el.focus();
    // The native setter, so frameworks such as React see the change
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.blur();
  }, token);
  pending.delete(token);
}
