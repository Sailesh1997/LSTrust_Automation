import { Locator, Page } from '@playwright/test';
import { AbstractPage } from '../../../main/abstract-page';

export abstract class BasePage implements AbstractPage {
  constructor(public page: Page) {}

  abstract name(): string;

  elements(): Map<string, Locator> {
    const map = new Map<string, Locator>();
    for (const [key, value] of Object.entries(this)) {
      if (value && typeof value === 'object' && typeof (value as Locator).click === 'function' && key !== 'page') {
        map.set(key, value as Locator);
      }
    }
    return map;
  }

  /**
   * The message under a form field, marked with data-cy="errorAt_<field id>".
   * The phone fields and the TIN lost that marker on DEV (reported to the developers), so for them the message is found
   * as the text inside the field's own block (the nearest element holding both its label and its input), leaving out
   * the label. This is limited to these text fields: in dropdown fields the same search would also match the options.
   */
  fieldError(field: string): Locator {
    const marked = this.page.getByTestId(`errorAt_${field}`);
    if (!BasePage.FIELDS_WITHOUT_ERROR_MARKER.has(field)) return marked;
    const fieldBlock = `//*[@id="${field}"]/ancestor::*[.//label[@for="${field}"]][1]`;
    return marked.or(this.page.locator(`xpath=${fieldBlock}//div[not(*)][normalize-space()][not(ancestor::label)]`));
  }

  /** Field ids whose message has no errorAt_ marker on DEV. */
  private static readonly FIELDS_WITHOUT_ERROR_MARKER = new Set(['businessPhone', 'alternatePhone', 'groupAdminPhone', 'taxIdentificationNumberMasked']);

  get pageMessage(): Locator {
    return this.page.getByTestId('errorMessage');
  }

  requiredMarker(fieldId: string): Locator {
    return this.page.locator(`label[for="${fieldId}"] [data-required="*"]`);
  }

  reactSelect(cy: string, scope: Page | Locator = this.page): Locator {
    return scope.locator(`[data-cy="${cy}"][data-select]`);
  }

  async chooseOption(select: Locator, option: string): Promise<void> {
    await select.click();
    await this.page.keyboard.type(option, { delay: 20 });
    const escaped = option.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const text = new RegExp(`^\\s*${escaped}\\s*$`);
    await this.page.getByRole('option', { name: option, exact: true })
      .or(this.page.getByTestId(/^dropdownValue_/).filter({ hasText: text }))
      .first()
      .click();
  }

  async enterDate(input: Locator, mmddyyyy: string): Promise<void> {
    await input.fill(mmddyyyy);
    await input.press('Tab');
  }

  async enterAndLeave(input: Locator, value: string): Promise<void> {
    await input.fill(value);
    await input.press('Tab');
  }

  async uploadFile(container: Locator, filePath: string): Promise<void> {
    await container.locator('input[type="file"]').setInputFiles(filePath);
  }
}
