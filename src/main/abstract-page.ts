/**
 * Contract for all page objects used by the test framework.
 * Implementations expose a stable name, an element registry, and a Playwright Page instance.
 */
import { Locator, Page } from "@playwright/test";

export interface AbstractPage {
  /** Returns the human-readable page name used by PageRegistry and step definitions. */
  name(): string;

  /** Returns a map of element labels to their Playwright locators. */
  elements(): Map<string, Locator>;

  /** The Playwright Page instance associated with this page object. */
  page: Page; 
};
