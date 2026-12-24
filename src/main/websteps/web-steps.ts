import fs from 'fs';
import path from 'path';
import { expect, Locator, Page, TestInfo } from '@playwright/test';
import { DataTable } from 'playwright-bdd';
import { Fixture, Given, Then, When } from 'playwright-bdd/decorators';
import type { test } from '../fixtures';
import { AbstractPage } from '../abstract-page';
import { PageRegistry } from '../page-registry';
import { runDataValue, saveRunData } from '../support/run-data';
import { resolveValue } from '../support/values';
import { emailWithSubject, newCode, waitForMessage } from '../support/mailbox';
import { enterSecret } from '../support/secret-input';
import { clearSavedSessions, restoreSession, saveSession } from '../support/session';
import { readSpreadsheetTexts, writeSpreadsheet } from '../support/spreadsheet';

/** Where downloaded and created files go. */
const FILES_DIR = 'test-results/files';

/**
 * Generic steps for any web project. A feature names page objects ("Login Page") and their
 * elements ("SIGN IN BUTTON"); values can use the placeholders of support/values.ts.
 */
@Fixture<typeof test>('webSteps')
export class WebSteps {
  private currentPage?: AbstractPage;
  private readonly startedAt = new Date();

  constructor(private readonly page: Page, private readonly testInfo: TestInfo) {}

  /** Locator of an element of the current page object. */
  element(name: string): Locator {
    if (!this.currentPage) throw new Error('No page object selected: start with \'the browser is on the "<Page Name>"\'');
    const locator = this.currentPage.elements().get(name);
    if (!locator) throw new Error(`"${name}" is not an element of "${this.currentPage.name()}"`);
    return locator;
  }

  // ---------- Browser and pages ----------

  @Given('the browser opens {string}')
  async open(url: string) {
    await this.page.goto(resolveValue(url));
  }

  @Given('the browser is on the {string}')
  async onPage(pageName: string) {
    this.currentPage = PageRegistry.getPageByName(pageName);
    expect(this.currentPage, `Page object "${pageName}"`).toBeDefined();
  }

  /** Waits up to 90 seconds: the URL often changes only after the server has saved a form. */
  @Then('the page URL contains {string}')
  async urlContains(text: string) {
    await expect(this.page).toHaveURL(new RegExp(escapeRegExp(resolveValue(text))), { timeout: 90_000 });
  }

  @Then('the page URL does not contain {string}')
  async urlDoesNotContain(text: string) {
    await expect(this.page).not.toHaveURL(new RegExp(escapeRegExp(resolveValue(text))));
  }

  @When('the page is refreshed')
  async refresh() {
    await this.page.reload();
  }

  @When('the browser goes back to the previous page')
  async back() {
    await this.page.goBack();
  }

  /** For pages that show a result only after a slow job: refreshes every 15 seconds, for up to 5 minutes. */
  @Then('the page is refreshed until {string} is visible')
  async refreshUntilVisible(name: string) {
    this.testInfo.setTimeout(this.testInfo.timeout + 300_000);
    await expect(async () => {
      await this.page.reload();
      await expect(this.element(name)).toBeVisible({ timeout: 15_000 });
    }, `"${name}" is visible after a refresh`).toPass({ timeout: 300_000 });
  }

  // ---------- Sign-in ----------

  /**
   * Signs in on the current page object, which lists EMAIL INPUT, PASSWORD INPUT, SIGN IN BUTTON
   * and SIGNED IN MARKER (shown only when signed in). The session is reused within the run.
   */
  @Given('{string} signs in at {string} with the password from {string}')
  async signIn(email: string, loginPath: string, passwordVariable: string) {
    const user = resolveValue(email);
    const password = process.env[passwordVariable];
    if (!password) throw new Error(`Environment variable ${passwordVariable} is not set`);
    const signedIn = this.element('SIGNED IN MARKER');
    const signInButton = this.element('SIGN IN BUTTON');

    await this.clearBrowserSession();
    if (await restoreSession(this.page, user)) {
      await this.page.goto('/');
      const state = await Promise.race([
        signedIn.waitFor({ timeout: 30_000 }).then(() => 'signed in'),
        signInButton.waitFor({ timeout: 30_000 }).then(() => 'signed out'),
      ]).catch(() => 'signed out');
      if (state === 'signed in') return;
      await this.clearBrowserSession();
    }

    await this.page.goto(resolveValue(loginPath));
    await this.element('EMAIL INPUT').fill(user);
    await enterSecret(this.element('PASSWORD INPUT'), password);
    await signInButton.click();
    await expect(signedIn, `${user} is signed in`).toBeVisible({ timeout: 60_000 });
    await saveSession(this.page, user);
  }

  /** Signs the browser out without a Log Out call, so the saved session stays usable. */
  private async clearBrowserSession() {
    await this.page.context().clearCookies();
    await this.page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    }).catch(() => undefined);
  }

  /** Use after a user's status or password changes. */
  @When('the saved browser sessions are cleared')
  async clearSessions() {
    clearSavedSessions();
  }

  // ---------- Actions ----------

  @When('{string} is clicked')
  async click(name: string) {
    await this.element(name).click();
  }

  /** For pages that can swallow a click while they finish loading: clicks again until the URL changes. */
  @When('{string} is clicked until the page URL contains {string}')
  async clickUntilUrl(name: string, text: string) {
    const url = new RegExp(escapeRegExp(resolveValue(text)));
    await expect(async () => {
      if (!url.test(this.page.url())) await this.element(name).click({ timeout: 15_000 });
      await expect(this.page).toHaveURL(url, { timeout: 10_000 });
    }, `"${name}" opens ${text}`).toPass({ timeout: 60_000 });
  }

  /** For forms that can clear a message while they finish loading: clicks again until the element is visible. */
  @When('{string} is clicked until {string} is visible')
  async clickUntilVisible(name: string, other: string) {
    await expect(async () => {
      if (!(await this.element(other).first().isVisible())) await this.element(name).click({ timeout: 15_000 });
      await expect(this.element(other).first()).toBeVisible({ timeout: 5_000 });
    }, `"${name}" shows "${other}"`).toPass({ timeout: 60_000 });
  }

  @When('{string} is double-clicked')
  async doubleClick(name: string) {
    await this.element(name).dblclick();
  }

  @When('{string} is hovered over')
  async hover(name: string) {
    await this.element(name).hover();
  }

  /** Styled tick-boxes and radios often hide the real input, so it is ticked even when covered. */
  @When('{string} is checked')
  async check(name: string) {
    await this.element(name).check({ force: true });
  }

  @When('{string} is unchecked')
  async uncheck(name: string) {
    await this.element(name).uncheck({ force: true });
  }

  @When('an empty area of the page is clicked')
  async clickOutside() {
    await this.page.mouse.click(10, 10);
  }

  /** Closes a pop-up whenever it appears during the scenario. */
  @Given('whenever {string} appears, {string} is clicked')
  async closeWhenShown(popup: string, button: string) {
    const close = this.element(button);
    await this.page.addLocatorHandler(this.element(popup), async () => {
      await close.click();
    });
  }

  @When('{string} is entered in {string}')
  async enter(text: string, name: string) {
    await this.element(name).fill(resolveValue(text));
  }

  /** Types key by key, for fields that format the value while it is typed. */
  @When('{string} is typed in {string}')
  async type(text: string, name: string) {
    await this.element(name).clear();
    await this.element(name).pressSequentially(resolveValue(text), { delay: 20 });
  }

  @When('{string} is cleared')
  async clear(name: string) {
    await this.element(name).clear();
  }

  @When('the key {string} is pressed in {string}')
  async press(key: string, name: string) {
    await this.element(name).press(key);
  }

  /** The value is not shown in the report or the trace (for passwords). */
  @When('the environment variable {string} is entered in {string}')
  async enterVariable(variable: string, name: string) {
    const value = process.env[variable];
    if (!value) throw new Error(`Environment variable ${variable} is not set`);
    await enterSecret(this.element(name), value);
  }

  /** Columns: element | value */
  @When('these values are entered:')
  async enterValues(table: DataTable) {
    for (const row of table.hashes()) await this.element(row.element).fill(resolveValue(row.value));
  }

  @When('{string} is selected from the dropdown {string}')
  async select(option: string, name: string) {
    await this.element(name).selectOption(resolveValue(option));
  }

  /** For dropdowns that are not a <select>: the element is the open list of options. */
  @When('{string} is selected from the custom dropdown {string}')
  async selectCustom(option: string, name: string) {
    await this.element(name).getByText(resolveValue(option), { exact: true }).click();
  }

  /** For searchable dropdowns: types the option and picks it from the list. */
  @When('{string} is typed and chosen in {string}')
  async choose(option: string, name: string) {
    const value = resolveValue(option);
    await this.element(name).click();
    await this.page.keyboard.type(value, { delay: 20 });
    // Some dropdowns do not mark their options with the option role; an open menu is drawn last on the page
    const listed = this.page.getByRole('option', { name: value, exact: true });
    const text = this.page.getByText(value, { exact: true }).filter({ visible: true }).last();
    await listed.or(text).first().waitFor();
    await ((await listed.count()) ? listed.first() : text).click();
  }

  @When('the option at index {int} is selected from the custom dropdown {string}')
  async selectIndex(index: number, name: string) {
    await this.element(name).nth(index).click();
  }

  /** Empties a list with a select-all and a delete button; nothing is clicked when the list is already empty. */
  @When('all items of {string} are removed by clicking {string} and then {string}')
  async removeAll(list: string, selectAll: string, remove: string) {
    if (await this.element(list).count()) {
      await this.element(selectAll).click();
      await this.element(remove).click();
    }
    await expect(this.element(list)).toHaveCount(0, { timeout: 30_000 });
  }

  /** The same, for lists that ask to confirm the delete. */
  @When('all items of {string} are removed by clicking {string}, {string} and {string}')
  async removeAllConfirmed(list: string, selectAll: string, remove: string, confirm: string) {
    if (await this.element(list).count()) {
      await this.element(selectAll).click();
      await this.element(remove).click();
      await this.element(confirm).click();
    }
    await expect(this.element(list)).toHaveCount(0, { timeout: 30_000 });
  }

  @When('the item {string} is clicked in the list {string}')
  async clickInList(text: string, name: string) {
    await this.element(name).filter({ hasText: resolveValue(text) }).first().click();
  }

  /** Clicks an element inside the item of a list that has the text, e.g. the menu button of one table row. */
  @When('{string} is clicked in the item of {string} with the text {string}')
  async clickInItem(name: string, list: string, text: string) {
    await this.element(list).filter({ hasText: resolveValue(text) }).first().locator(this.element(name)).click();
  }

  /** Scrolls the element and every scrollable area in it to the bottom, until nothing more loads. */
  @When('{string} is scrolled to the end')
  async scrollToEnd(name: string) {
    const element = this.element(name);
    await expect(async () => {
      const more = await element.evaluate((root) => {
        let left = false;
        for (const e of [root, ...Array.from(root.querySelectorAll('*'))]) {
          if (e.scrollHeight <= e.clientHeight + 20) continue;
          if (e.scrollTop + e.clientHeight < e.scrollHeight - 2) left = true;
          e.scrollTop = e.scrollHeight;
        }
        return left;
      });
      expect(more, `"${name}" is scrolled to the end`).toBe(false);
    }).toPass({ timeout: 20_000, intervals: [300] });
  }

  /** For a code entered in one box, or in a row of one-character boxes. */
  @When('the code {string} is entered in {string}')
  async enterCode(code: string, name: string) {
    await this.fillCode(resolveValue(code), name);
  }

  /** A fixed pause. Prefer a step that checks what the page shows. */
  @When('the test waits {int} seconds for {string}')
  async wait(seconds: number, _reason: string) {
    await this.page.waitForTimeout(seconds * 1000);
  }

  // ---------- Checks ----------

  @Then('{string} is visible')
  async visible(name: string) {
    await expect(this.element(name)).toBeVisible();
  }

  /** For results that take longer than the usual wait, such as a file being processed. */
  @Then('{string} is visible within {int} seconds')
  async visibleWithin(name: string, seconds: number) {
    await expect(this.element(name)).toBeVisible({ timeout: seconds * 1000 });
  }

  @Then('{string} is enabled within {int} seconds')
  async enabledWithin(name: string, seconds: number) {
    await expect(this.element(name)).toBeEnabled({ timeout: seconds * 1000 });
  }

  @Then('{string} is not visible')
  async hidden(name: string) {
    await expect(this.element(name)).toBeHidden();
  }

  @Then('{string} is enabled')
  async enabled(name: string) {
    await expect(this.element(name)).toBeEnabled();
  }

  @Then('{string} is disabled')
  async disabled(name: string) {
    await expect(this.element(name)).toBeDisabled();
  }

  @Then('{string} is marked as selected')
  async selected(name: string) {
    await expect(this.element(name)).toBeChecked();
  }

  @Then('{string} is marked as deselected')
  async deselected(name: string) {
    await expect(this.element(name)).not.toBeChecked();
  }

  @Then('{string} is displayed in {string}')
  async hasText(text: string, name: string) {
    await expect(this.element(name)).toHaveText(resolveValue(text));
  }

  @Then('{string} is contained in the text of {string}')
  async containsText(text: string, name: string) {
    await expect(this.element(name)).toContainText(resolveValue(text));
  }

  @Then('{string} is not contained in the text of {string}')
  async notContainsText(text: string, name: string) {
    await expect(this.element(name)).not.toContainText(resolveValue(text));
  }

  @Then('{string} is editable')
  async editable(name: string) {
    await expect(this.element(name)).toBeEditable();
  }

  /** For lists and tables: the element matches every row; the row is found by a text in it. */
  @Then('the item of {string} with the text {string} contains {string}')
  async itemContains(name: string, rowText: string, text: string) {
    await expect(this.element(name).filter({ hasText: resolveValue(rowText) })).toContainText(resolveValue(text));
  }

  /** Counts from 1, in page order. */
  @Then('item {int} of {string} contains {string}')
  async nthContains(index: number, name: string, text: string) {
    await expect(this.element(name).nth(index - 1)).toContainText(resolveValue(text));
  }

  @Then('{string} contains a number')
  async containsNumber(name: string) {
    await expect(this.element(name)).toHaveText(/\d/);
  }

  @Then('{string} has a value')
  async hasAnyValue(name: string) {
    await expect(this.element(name)).toHaveValue(/\S/);
  }

  @Then('{string} has the value {string}')
  async hasValue(name: string, value: string) {
    await expect(this.element(name)).toHaveValue(resolveValue(value));
  }

  /** For inputs and text areas whose value holds more than the text. */
  @Then('{string} is contained in the value of {string}')
  async valueContains(text: string, name: string) {
    await expect(this.element(name)).toHaveValue(new RegExp(escapeRegExp(resolveValue(text))));
  }

  @Then('{string} is not contained in the value of {string}')
  async valueDoesNotContain(text: string, name: string) {
    await expect(this.element(name)).not.toHaveValue(new RegExp(escapeRegExp(resolveValue(text))));
  }

  @Then('the page shows the text {string}')
  async pageShows(text: string) {
    await expect(this.page.getByText(resolveValue(text), { exact: true }).filter({ visible: true }).first()).toBeVisible();
  }

  @Then('the page does not show the text {string}')
  async pageDoesNotShow(text: string) {
    await expect(this.page.getByText(resolveValue(text), { exact: true })).toHaveCount(0);
  }

  @Then('the number of {string} is {int}')
  async count(name: string, count: number) {
    await expect(this.element(name)).toHaveCount(count);
  }

  @Then('the number of {string} is more than {int}')
  async countMoreThan(name: string, count: number) {
    await expect.poll(() => this.element(name).count()).toBeGreaterThan(count);
  }

  /** Fails when the list is empty. */
  @Then('every item of {string} contains {string}')
  async everyItemContains(name: string, text: string) {
    const items = this.element(name);
    await expect(items.first()).toBeVisible();
    // Waits while the list is still changing, e.g. after a filter
    await expect(items.filter({ hasNotText: resolveValue(text) }), `Items of "${name}" without "${text}"`).toHaveCount(0);
  }

  /** Column: text. Fails when the list is empty. */
  @Then('every item of {string} is one of:')
  async everyItemIsOneOf(name: string, table: DataTable) {
    const allowed = table.hashes().map((row) => resolveValue(row.text));
    const items = this.element(name);
    await expect(items.first()).toBeVisible();
    // Polls while the list is still changing
    await expect.poll(async () => (await items.allInnerTexts()).map((t) => t.trim()).filter((t) => !allowed.includes(t)), `Items of "${name}" not in the table`).toEqual([]);
  }

  /** The browser needs the clipboard permissions (set in playwright.config.ts). */
  @Then('the clipboard contains {string}')
  async clipboardContains(text: string) {
    await expect.poll(() => this.page.evaluate(() => navigator.clipboard.readText())).toContain(resolveValue(text));
  }

  @Then('{string} has the attribute {string} set to {string}')
  async attribute(name: string, attribute: string, value: string) {
    await expect(this.element(name)).toHaveAttribute(attribute, resolveValue(value));
  }

  @Then('{string} has the CSS property {string} set to {string}')
  async css(name: string, property: string, value: string) {
    await expect(this.element(name)).toHaveCSS(property, resolveValue(value));
  }

  /** Columns: element | text */
  @Then('each element displays its text:')
  async eachHasText(table: DataTable) {
    for (const row of table.hashes()) await expect.soft(this.element(row.element), row.element).toHaveText(resolveValue(row.text));
  }

  /** Columns: element | text */
  @Then('each element contains its text:')
  async eachContainsText(table: DataTable) {
    for (const row of table.hashes()) await expect.soft(this.element(row.element), row.element).toContainText(resolveValue(row.text));
  }

  /** Column: text. The element matches several items, e.g. menu links. */
  @Then('the items of {string} are, in order:')
  async itemsInOrder(name: string, table: DataTable) {
    await expect(this.element(name)).toHaveText(table.hashes().map((row) => resolveValue(row.text)));
  }

  /** Column: text */
  @Then('the following texts are displayed in {string}:')
  async textsIn(name: string, table: DataTable) {
    for (const row of table.hashes()) await expect.soft(this.element(name)).toContainText(resolveValue(row.text));
  }

  /** Column: text */
  @Then('the page shows these texts:')
  async pageShowsTexts(table: DataTable) {
    for (const row of table.hashes()) await expect.soft(this.page.getByText(resolveValue(row.text), { exact: true }).filter({ visible: true }).first(), row.text).toBeVisible();
  }

  @Then('a screenshot {string} is attached')
  async screenshot(label: string) {
    await this.testInfo.attach(label, { body: await this.page.screenshot({ fullPage: true }), contentType: 'image/png' });
  }

  // ---------- Stored values (kept for the run, used as {data:key}) ----------

  @When('the text of {string} is stored as {string}')
  async storeText(name: string, key: string) {
    saveRunData(key, ((await this.element(name).textContent()) ?? '').trim());
  }

  @When('the value of {string} is stored as {string}')
  async storeValue(name: string, key: string) {
    saveRunData(key, await this.element(name).inputValue());
  }

  @When('the attribute {string} of {string} is stored as {string}')
  async storeAttribute(attribute: string, name: string, key: string) {
    saveRunData(key, (await this.element(name).getAttribute(attribute)) ?? '');
  }

  /** Stores the part of the text that matches a regular expression, e.g. "W[0-9]+". */
  @When('the part of the text of {string} matching {string} is stored as {string}')
  async storeMatch(name: string, pattern: string, key: string) {
    const text = (await this.element(name).textContent()) ?? '';
    const match = text.match(new RegExp(pattern));
    expect(match, `"${text}" matches ${pattern}`).not.toBeNull();
    saveRunData(key, match![0]);
  }

  /** Stores the texts of all items of a list, to compare them later. */
  @When('the texts of {string} are stored as {string}')
  async storeTexts(name: string, key: string) {
    saveRunData(key, JSON.stringify(await this.element(name).allInnerTexts()));
  }

  @Then('the texts of {string} are the ones stored as {string}')
  async sameTexts(name: string, key: string) {
    const stored = runDataValue(key);
    expect(stored, `Something was stored as "${key}"`).toBeDefined();
    await expect.poll(() => this.element(name).allInnerTexts()).toEqual(JSON.parse(stored!));
  }

  @When('the last part of the page URL is stored as {string}')
  async storeUrlPart(key: string) {
    saveRunData(key, new URL(this.page.url()).pathname.split('/').filter(Boolean).pop() ?? '');
  }

  @When('{string} is stored as {string}')
  async store(value: string, key: string) {
    saveRunData(key, resolveValue(value));
  }

  /** Skips the scenario (Blocked) when the scenario that stores the value did not pass. */
  @Given('{string} was stored earlier in this run')
  async requireStored(key: string) {
    this.testInfo.skip(runDataValue(key) === undefined, `Blocked: nothing was stored as "${key}" earlier in this run.`);
  }

  /** Stops a retry from creating the same record twice. */
  @Given('{string} has not been stored yet in this run')
  async requireNotStored(key: string) {
    expect(runDataValue(key), `"${key}" was already stored in this run, so this would create a duplicate`).toBeUndefined();
  }

  // ---------- Files ----------

  @When('{string} is uploaded to {string}')
  async upload(filePath: string, name: string) {
    await this.element(name).setInputFiles(path.resolve(process.cwd(), resolveValue(filePath)));
  }

  /**
   * Writes test-results/files/<name>. Columns: the header row, then one row per line.
   * Whole numbers are written as numbers and MM-DD-YYYY or MM/DD/YYYY as dates.
   */
  @Given('the Excel file {string} is created with these rows:')
  async createExcel(fileName: string, table: DataTable) {
    await writeSpreadsheet(path.join(FILES_DIR, resolveValue(fileName)), table.raw().map((row) => row.map(resolveValue)));
  }

  @Given('the Excel file {string} with the sheet {string} is created with these rows:')
  async createExcelSheet(fileName: string, sheet: string, table: DataTable) {
    await writeSpreadsheet(path.join(FILES_DIR, resolveValue(fileName)), table.raw().map((row) => row.map(resolveValue)), resolveValue(sheet));
  }

  @When('the Excel file {string} is uploaded to {string}')
  async uploadExcel(fileName: string, name: string) {
    await this.element(name).setInputFiles(path.resolve(FILES_DIR, resolveValue(fileName)));
  }

  /** Saves the file in test-results/files under the given name. */
  @When('{string} is clicked to download the file {string}')
  async download(name: string, fileName: string) {
    const download = this.page.waitForEvent('download');
    await this.element(name).click();
    await (await download).saveAs(path.resolve(FILES_DIR, resolveValue(fileName)));
  }

  @Then('the downloaded file {string} is larger than {int} bytes')
  async fileSize(fileName: string, size: number) {
    expect(fs.statSync(path.resolve(FILES_DIR, resolveValue(fileName))).size).toBeGreaterThan(size);
  }

  /** Column: text */
  @Then('the Excel file {string} contains these texts:')
  async excelTexts(fileName: string, table: DataTable) {
    const texts = await readSpreadsheetTexts(path.resolve(FILES_DIR, resolveValue(fileName)));
    for (const row of table.hashes()) expect.soft(texts.some((t) => t.includes(resolveValue(row.text))), `"${row.text}" in ${fileName}`).toBe(true);
  }

  // ---------- Email (test mailbox, see support/mailbox.ts) ----------

  @Then('an email with the subject {string} is received by {string}')
  async emailReceived(subject: string, address: string) {
    await emailWithSubject(resolveValue(address), resolveValue(subject));
  }

  /** Only an email sent after the scenario started, e.g. a resent invitation. */
  @Then('a new email with the subject {string} is received by {string}')
  async newEmailReceived(subject: string, address: string) {
    await waitForMessage(resolveValue(address), resolveValue(subject), this.startedAt);
  }

  @Then('the email with the subject {string} to {string} contains {string}')
  async emailContains(subject: string, address: string, text: string) {
    const mail = await emailWithSubject(resolveValue(address), resolveValue(subject));
    expect(mail.text).toContain(resolveValue(text));
  }

  /** Column: file */
  @Then('the email with the subject {string} to {string} has these attachments:')
  async emailAttachments(subject: string, address: string, table: DataTable) {
    const mail = await emailWithSubject(resolveValue(address), resolveValue(subject));
    for (const row of table.hashes()) expect.soft(mail.attachments, row.file).toContainEqual(expect.stringContaining(resolveValue(row.file)));
  }

  /** Opens the first link of the email whose address contains the given text. */
  @When('the link with {string} in the email with the subject {string} to {string} is opened')
  async openEmailLink(linkText: string, subject: string, address: string) {
    const mail = await emailWithSubject(resolveValue(address), resolveValue(subject));
    const link = mail.links.find((l) => l.includes(resolveValue(linkText)));
    expect(link, `A link with "${linkText}" in the email "${subject}"`).toBeDefined();
    await this.page.goto(link!);
  }

  /** A 6-digit code from an email received after the scenario started. */
  @When('the code emailed to {string} is entered in {string}')
  async enterEmailedCode(address: string, name: string) {
    await this.fillCode(await newCode(resolveValue(address), this.startedAt), name);
  }

  private async fillCode(code: string, name: string) {
    const boxes = this.element(name);
    if ((await boxes.count()) <= 1) return boxes.fill(code);
    for (let i = 0; i < code.length; i++) await boxes.nth(i).fill(code[i]);
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Creates the steps object of a test (used by fixtures.ts). */
export async function createWebSteps(page: Page, testInfo: TestInfo): Promise<WebSteps> {
  await PageRegistry.init(page, path.resolve(process.cwd(), process.env.WEB_PAGES_DIR || 'src/test/pages'));
  fs.mkdirSync(path.resolve(FILES_DIR), { recursive: true });
  return new WebSteps(page, testInfo);
}
