import { Page } from '@playwright/test';
import { AbstractPage } from './abstract-page';

export type PageClass = new (page: Page) => AbstractPage;

/** Page object classes marked with @webPage. */
export const WEB_PAGES: PageClass[] = [];

/** Marks a page object class so the web steps can find it by its name(). */
export function webPage(target: PageClass, _context: ClassDecoratorContext): void {
  WEB_PAGES.push(target);
}
