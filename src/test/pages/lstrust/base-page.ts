import { Locator, Page } from '@playwright/test';
import { AbstractPage } from '../../../main/abstract-page';

export abstract class BasePage implements AbstractPage {
  constructor(public page: Page) {}

  abstract name(): string;

  /** Locator properties by name for the web steps: signInButton is "SIGN IN BUTTON". */
  elements(): Map<string, Locator> {
    const map = new Map<string, Locator>();
    for (const [key, value] of Object.entries(this)) {
      if (value && typeof value === 'object' && typeof (value as Locator).click === 'function' && key !== 'page') {
        map.set(key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toUpperCase(), value as Locator);
      }
    }
    return map;
  }

  /**
   * Error message under a field (data-cy="errorAt_<id>").
   * Phone and TIN fields have no marker on DEV, so the text is read from the field block.
   */
  fieldError(field: string): Locator {
    const marked = this.page.getByTestId(`errorAt_${field}`);
    if (!BasePage.FIELDS_WITHOUT_ERROR_MARKER.has(field)) return marked;
    const fieldBlock = `//*[@id="${field}"]/ancestor::*[.//label[@for="${field}"]][1]`;
    // The message is the last text of the field block (a dropdown shows "Select" first)
    return marked.or(this.page.locator(`xpath=${fieldBlock}//div[not(*)][normalize-space()][not(ancestor::label)]`).last());
  }

  /** Field ids whose message has no errorAt_ marker on DEV. */
  private static readonly FIELDS_WITHOUT_ERROR_MARKER = new Set(['businessPhone', 'alternatePhone', 'groupAdminPhone', 'taxIdentificationNumberMasked', 'telephone', 'mobilePhone', 'userRole']);

  get pageMessage(): Locator {
    return this.page.getByTestId('errorMessage');
  }

  requiredMarker(fieldId: string): Locator {
    return this.page.locator(`label[for="${fieldId}"] [data-required="*"]`);
  }

  reactSelect(cy: string, scope: Page | Locator = this.page): Locator {
    return scope.locator(`[data-cy="${cy}"][data-select]`);
  }

}
