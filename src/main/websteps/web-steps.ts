/**
 * Generic web steps for any project built on playwright-bdd.
 * A project adds feature files and page objects (decorated with @webPage); each page object lists
 * its elements by name in elements(), e.g. "SIGN IN BUTTON", and the steps below use those names.
 */

import { createBdd, DataTable } from 'playwright-bdd';
import { expect, Locator } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { PageRegistry } from '../page-registry';
import { AbstractPage } from '../abstract-page';
import { DownloadUtils } from '../utils/downloadUtils';

const { Before, Given, When, Then } = createBdd();

/** Page objects folder, relative to the project root (WEB_PAGES_DIR overrides it). */
const PAGES_DIR = process.env.WEB_PAGES_DIR || 'src/test/pages';

let currentPage: AbstractPage | undefined;
let testData: Record<string, string> = {};
let resolveValue: (value: string) => string = (value) => value;

/** Lets a project replace its own placeholders (e.g. {RUN}) in the values of the steps. */
export function setValueResolver(resolver: (value: string) => string): void {
  resolveValue = resolver;
}

/** Locator of an element of the current page object. */
export function element(name: string): Locator {
  if (!currentPage) throw new Error('No page object selected: use \'the browser is on the "<Page Name>"\' first');
  const locator = currentPage.elements().get(name);
  if (!locator) throw new Error(`"${name}" is not an element of "${currentPage.name()}"`);
  return locator;
}

/** Value stored earlier in the scenario. */
export function readTestData(key: string): string {
  if (!(key in testData)) throw new Error(`No test data is stored as "${key}"`);
  return testData[key];
}

/** Page objects and test data are fresh in every scenario. */
Before(async ({ page }) => {
  currentPage = undefined;
  testData = {};
  await PageRegistry.init(page, path.resolve(process.cwd(), PAGES_DIR));
});

// ---------- Browser and pages ----------

Given('the browser opens {string}', async ({ page }, url: string) => {
  await page.goto(resolveValue(url));
});

Given('the browser is on the {string}', async ({}, pageName: string) => {
  currentPage = PageRegistry.getPageByName(pageName);
  expect(currentPage, `Page object "${pageName}"`).toBeDefined();
});

Then('the page URL contains {string}', async ({ page }, text: string) => {
  await expect(page).toHaveURL(new RegExp(resolveValue(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

When('the page is refreshed', async ({ page }) => {
  await page.reload();
});

When('the browser goes back to the previous page', async ({ page }) => {
  await page.goBack();
});

// ---------- Actions ----------

When('{string} is clicked', async ({}, name: string) => {
  await element(name).click();
});

When('{string} is hovered over', async ({}, name: string) => {
  await element(name).hover();
});

When('{string} is checked', async ({}, name: string) => {
  await element(name).check();
});

When('an empty area of the page is clicked', async ({ page }) => {
  await page.mouse.click(10, 10);
});

When('{string} is entered in {string}', async ({}, text: string, name: string) => {
  await element(name).fill(resolveValue(text));
});

When('the environment variable {string} is entered in {string}', async ({}, variable: string, name: string) => {
  await element(name).fill(process.env[variable] ?? '');
});

When('the test data value {string} is entered in {string}', async ({}, key: string, name: string) => {
  await element(name).fill(readTestData(key));
});

When('{string} is selected from the dropdown {string}', async ({}, option: string, name: string) => {
  await element(name).selectOption(resolveValue(option));
});

When('the environment variable {string} is selected from the dropdown {string}', async ({}, variable: string, name: string) => {
  await element(name).selectOption(process.env[variable] ?? '');
});

/** For dropdowns that are not a <select>: the element is the list of options. */
When('{string} is selected from the custom dropdown {string}', async ({}, option: string, name: string) => {
  await element(name).getByText(resolveValue(option), { exact: true }).click();
});

When('the option at index {int} is selected from the custom dropdown {string}', async ({}, index: number, name: string) => {
  await element(name).nth(index).click();
});

When('the test data value {string} is selected from the custom dropdown {string}', async ({}, key: string, name: string) => {
  await element(name).getByText(readTestData(key), { exact: true }).click();
});

When('the item with the test data value {string} is clicked in the list {string}', async ({}, key: string, name: string) => {
  await element(name).filter({ hasText: readTestData(key) }).click();
});

When('the date at index {int} is selected in {string}', async ({}, index: number, name: string) => {
  await element(name).nth(index).click();
});

/** A fixed pause. Prefer a step that checks what the page shows. */
When('the test waits {int} seconds for {string}', async ({ page }, seconds: number, _reason: string) => {
  await page.waitForTimeout(seconds * 1000);
});

// ---------- Checks ----------

Then('{string} is visible', async ({}, name: string) => {
  await expect(element(name)).toBeVisible();
});

Then('{string} is not visible', async ({}, name: string) => {
  await expect(element(name)).toBeHidden();
});

Then('{string} is enabled', async ({}, name: string) => {
  await expect(element(name)).toBeEnabled();
});

Then('{string} is disabled', async ({}, name: string) => {
  await expect(element(name)).toBeDisabled();
});

Then('{string} is marked as selected', async ({}, name: string) => {
  await expect(element(name)).toBeChecked();
});

Then('{string} is marked as deselected', async ({}, name: string) => {
  await expect(element(name)).not.toBeChecked();
});

Then('{string} is displayed in {string}', async ({}, text: string, name: string) => {
  await expect(element(name)).toHaveText(resolveValue(text));
});

Then('{string} is contained in the text of {string}', async ({}, text: string, name: string) => {
  await expect(element(name)).toContainText(resolveValue(text));
});

Then('the number of {string} is {int}', async ({}, name: string, count: number) => {
  await expect(element(name)).toHaveCount(count);
});

Then('{string} has the attribute {string} set to {string}', async ({}, name: string, attribute: string, value: string) => {
  await expect(element(name)).toHaveAttribute(attribute, resolveValue(value));
});

Then('{string} has the CSS property {string} set to {string}', async ({}, name: string, property: string, value: string) => {
  await expect(element(name)).toHaveCSS(property, value);
});

/** Columns: element | text */
Then('each element displays its text:', async ({}, table: DataTable) => {
  for (const row of table.hashes()) await expect(element(row.element)).toHaveText(resolveValue(row.text));
});

/** Columns: element | text */
Then('each element contains its text:', async ({}, table: DataTable) => {
  for (const row of table.hashes()) await expect(element(row.element)).toContainText(resolveValue(row.text));
});

/** Column: text */
Then('the following texts are displayed in {string}:', async ({}, name: string, table: DataTable) => {
  for (const row of table.hashes()) await expect(element(name)).toContainText(resolveValue(row.text));
});

// ---------- Test data ----------

When('the text of {string} is stored as {string}', async ({}, name: string, key: string) => {
  testData[key] = ((await element(name).textContent()) ?? '').trim();
});

When('the attribute {string} of {string} is stored as {string}', async ({}, attribute: string, name: string, key: string) => {
  testData[key] = (await element(name).getAttribute(attribute)) ?? '';
});

Then('{string} contains the test data value {string}', async ({}, name: string, key: string) => {
  await expect(element(name)).toContainText(readTestData(key));
});

// ---------- Files ----------

When('{string} is uploaded to {string}', async ({}, filePath: string, name: string) => {
  await element(name).setInputFiles(path.resolve(process.cwd(), filePath));
});

When('{string} is clicked to download {string}', async ({ page }, name: string, fileName: string) => {
  fs.mkdirSync(DownloadUtils.downloadDir, { recursive: true });
  const downloadPromise = page.waitForEvent('download');
  await element(name).filter({ hasText: fileName }).first().click();
  const download = await downloadPromise;
  await download.saveAs(path.join(DownloadUtils.downloadDir, download.suggestedFilename()));
});

Then('{string} is downloaded with a size greater than {int} bytes', async ({}, fileName: string, size: number) => {
  expect(DownloadUtils.isFileDownloaded(fileName), `${fileName} is downloaded`).toBe(true);
  expect(DownloadUtils.getFileSize(fileName)).toBeGreaterThan(size);
});

When('all downloaded files are deleted', async () => {
  DownloadUtils.deleteAllFiles();
});
