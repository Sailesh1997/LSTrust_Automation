import fs from 'fs';
import path from 'path';
import { Page } from '@playwright/test';
import { AbstractPage } from './abstract-page';
import { WEB_PAGES } from './web-page';

/** Page objects of the current test, by the name their name() returns. */
let pages: Record<string, AbstractPage> = {};

export class PageRegistry {
  /** Loads every page object file under pagesDir and creates its @webPage classes for this page. */
  static async init(page: Page, pagesDir: string): Promise<void> {
    for (const file of tsFiles(pagesDir)) require(file);
    pages = {};
    for (const PageClass of WEB_PAGES) {
      const instance = new PageClass(page);
      if (pages[instance.name()]) throw new Error(`Two page objects are named "${instance.name()}"`);
      pages[instance.name()] = instance;
    }
  }

  static getPageByName(name: string): AbstractPage | undefined {
    return pages[name];
  }
}

function tsFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return tsFiles(full);
    return entry.name.endsWith('.ts') ? [full] : [];
  });
}
