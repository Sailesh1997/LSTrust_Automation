/**
 * Generic web steps for any project built on playwright-bdd and PageRegistry.
 * Elements are named by the locator properties of the current page object, e.g. "addAgentButton"
 * or the readable "Add Agent Button". Load this file in the steps glob of the BDD config.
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

/** Lets a project expand its own placeholders (e.g. {RUN} or {DATE+1}) in step values. */
export function setValueResolver(resolver: (value: string) => string): void {
  resolveValue = resolver;
}

/** Value stored by an earlier step of the scenario. */
export function readTestData(key: string): string {
  if (!(key in testData)) throw new Error(`No test data stored under the key "${key}"`);
  return testData[key];
}

const normalize = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Locator of the named element on the current page object. */
export function element(name: string): Locator {
  if (!currentPage) throw new Error('No current page: start with \'web browser is landed on the "<Page Name>"\'');
  const elements = currentPage.elements();
  const found = elements.get(name) ?? [...elements].find(([key]) => normalize(key) === normalize(name))?.[1];
  if (!found) throw new Error(`"${name}" is not an element of "${currentPage.name()}". Elements: ${[...elements.keys()].join(', ')}`);
  return found;
}

/** Fresh state and page objects for every scenario. */
Before(async ({ page }) => {
  currentPage = undefined;
  testData = {};
  await PageRegistry.init(page, path.resolve(process.cwd(), PAGES_DIR));
});

// ---------- Navigation ----------

Given('web browser is landed on the {string}', async ({}, pageName: string) => {
  currentPage = PageRegistry.getPageByName(pageName);
  expect(currentPage, `Page object "${pageName}" is registered`).toBeDefined();
});

Given('web browser is opened at {string}', async ({ page }, url: string) => {
  await page.goto(resolveValue(url));
});

Then('the page URL contains {string}', async ({ page }, text: string) => {
  await expect(page).toHaveURL(new RegExp(escapeRegExp(resolveValue(text))));
});

When('browser is refreshed current page', async ({ page }) => {
  await page.reload();
});

Then('browser is navigated to previous page', async ({ page }) => {
  await page.goBack();
});

// ---------- Actions ----------

When('{string} is clicked', async ({}, fieldName: string) => {
  await element(fieldName).click();
});

When('{string} is hovered', async ({}, fieldName: string) => {
  await element(fieldName).hover();
});

When('the {string} is checked', async ({}, fieldName: string) => {
  await element(fieldName).check();
});

When('click outside of element', async ({ page }) => {
  await page.mouse.click(10, 10);
});

When('{string} is entered in {string}', async ({}, text: string, fieldName: string) => {
  await element(fieldName).fill(resolveValue(text));
});

When('{string} is read by environment key {string} and entered in {string}', async ({}, _label: string, envKey: string, fieldName: string) => {
  await element(fieldName).fill(process.env[envKey] ?? '');
});

When('{string} is read by test data key {string} and entered in {string}', async ({}, _label: string, key: string, fieldName: string) => {
  await element(fieldName).fill(readTestData(key));
});

When('{string} is selected from dropdown {string}', async ({}, option: string, fieldName: string) => {
  await element(fieldName).selectOption(resolveValue(option));
});

When('{string} is read by environment key {string} and selected from dropdown {string}', async ({}, _label: string, envKey: string, fieldName: string) => {
  const value = process.env[envKey];
  if (!value) throw new Error(`Environment variable ${envKey} is not set`);
  await element(fieldName).selectOption(value);
});

When('{string} is selected from custom dropdown {string}', async ({}, option: string, fieldName: string) => {
  await element(fieldName).filter({ hasText: new RegExp(`^\\s*${escapeRegExp(resolveValue(option))}\\s*$`) }).click();
});

When('index {int} is selected from custom dropdown {string}', async ({}, index: number, fieldName: string) => {
  await element(fieldName).nth(index).click();
});

When('{string} is read by test data key {string} and selected from dropdown {string}', async ({}, _label: string, key: string, fieldName: string) => {
  await element(fieldName).filter({ hasText: readTestData(key) }).click();
});

Then('{string} from test data key {string} is clicked from list {string}', async ({}, _label: string, key: string, listField: string) => {
  await element(listField).filter({ hasText: readTestData(key) }).click();
});

When('date at index {int} is selected from {string}', async ({}, index: number, fieldName: string) => {
  await element(fieldName).nth(index).click();
});

/** Explicit pause; prefer a check on what the page shows. */
When('wait for {int} seconds {string}', async ({ page }, seconds: number, _reason: string) => {
  await page.waitForTimeout(seconds * 1000);
});

// ---------- Checks ----------

Then('{string} is visible', async ({}, fieldName: string) => {
  await expect(element(fieldName)).toBeVisible();
});

Then('{string} is not visible', async ({}, fieldName: string) => {
  await expect(element(fieldName)).not.toBeVisible();
});

Then('{string} is enabled', async ({}, fieldName: string) => {
  await expect(element(fieldName)).toBeEnabled();
});

Given('{string} is disabled', async ({}, fieldName: string) => {
  await expect(element(fieldName)).toBeDisabled();
});

Given('{string} is marked as selected', async ({}, fieldName: string) => {
  await expect(element(fieldName)).toBeChecked();
});

Given('{string} is marked as deselected', async ({}, fieldName: string) => {
  await expect(element(fieldName)).not.toBeChecked();
});

Then('{string} is displayed at {string}', async ({}, text: string, fieldName: string) => {
  await expect(element(fieldName)).toHaveText(resolveValue(text));
});

Then('{string} is contained in the text of {string}', async ({}, text: string, fieldName: string) => {
  await expect(element(fieldName)).toContainText(resolveValue(text));
});

Then('{int} is the size of {string}', async ({}, count: number, fieldName: string) => {
  await expect(element(fieldName)).toHaveCount(count);
});

When('the {string} has {string} attribute set to {string}', async ({}, fieldName: string, attr: string, value: string) => {
  await expect(element(fieldName)).toHaveAttribute(attr, resolveValue(value));
});

Then('{string} has CSS property {string} with value {string}', async ({}, fieldName: string, property: string, value: string) => {
  await expect(element(fieldName)).toHaveCSS(property, value);
});

/** Table columns: text | element */
Then('following text contains at respective elements:', async ({}, table: DataTable) => {
  for (const row of table.hashes()) await expect(element(row.element), `Text of "${row.element}"`).toContainText(resolveValue(row.text));
});

/** Table columns: text */
Then('following text are displayed at {string}:', async ({}, fieldName: string, table: DataTable) => {
  for (const row of table.hashes()) await expect(element(fieldName)).toContainText(resolveValue(row.text));
});

/** Table rows: element name | expected text (no header) */
Then('following elements with respective texts are present:', async ({}, table: DataTable) => {
  for (const [fieldName, text] of table.raw()) await expect(element(fieldName), `Text of "${fieldName}"`).toHaveText(resolveValue(text));
});

// ---------- Test data ----------

When('the {string} attribute of {string} is stored in test data key {string}', async ({}, attr: string, fieldName: string, key: string) => {
  testData[key] = (await element(fieldName).getAttribute(attr)) ?? '';
});

When('text is read from {string} and stored into test data key {string}', async ({}, fieldName: string, key: string) => {
  testData[key] = ((await element(fieldName).textContent()) ?? '').trim();
});

Then('{string} is read from the test data using the key {string} and verified with the text at element {string}', async ({}, _label: string, key: string, fieldName: string) => {
  await expect(element(fieldName)).toContainText(readTestData(key));
});

// ---------- Files ----------

When('{string} is uploaded at {string}', async ({}, filePath: string, fieldName: string) => {
  await element(fieldName).setInputFiles(path.resolve(process.cwd(), filePath));
});

Then('available files are deleted from {string} folder', async ({}, _folder: string) => {
  DownloadUtils.deleteAllFiles();
});

When('the {string} is clicked to download {string}', async ({ page }, fieldName: string, fileName: string) => {
  fs.mkdirSync(DownloadUtils.downloadDir, { recursive: true });
  const [download] = await Promise.all([page.waitForEvent('download'), element(fieldName).filter({ hasText: fileName }).first().click()]);
  await download.saveAs(path.join(DownloadUtils.downloadDir, download.suggestedFilename()));
});

Then('{string} is get downloaded with size greater than {int} bytes', async ({}, fileName: string, size: number) => {
  expect(DownloadUtils.isFileDownloaded(fileName), `${fileName} is downloaded`).toBeTruthy();
  expect(DownloadUtils.getFileSize(fileName)).toBeGreaterThan(size);
});
