/**
 * @fileoverview
 * This file defines step definitions and hooks for Playwright BDD tests.
 * It integrates Cucumber-like syntax with Playwright using the `playwright-bdd` library.
 * The file initializes pages, handles browser navigation, and verifies UI interactions dynamically
 * using the `PageRegistry` utility.
 */

import { createBdd, DataTable } from 'playwright-bdd';
import { expect } from '@playwright/test';
import { Locator, Page } from 'playwright';
import path from "path";
import fs from 'fs';
import { PageRegistry } from "../page-registry";
import { DownloadUtils } from '../utils/downloadUtils';
import { getCurrentDate } from "../utils/dateUtils";
const { Before, After, Given, When, Then } = createBdd();
let currentPage: any;
let testData: { [key: string]: any } = {};

/**
 * @description
 * Before all scenarios, initialize the page registry and navigate to the login page.
 * This ensures that all page objects are registered before tests begin.
 *
 * @param {Object} context - Test context object containing Playwright fixtures.
 * @param {Page} context.page - Playwright page instance.
 */
Before(async ({ page }: { page: Page }) => {
  await PageRegistry.init(page, path.join(__dirname, "../../test/pages"));
  await page.goto('');
});

/**
 * @description
 * After all scenarios, close the Playwright page if it exists.
 *
 * @param {Object} context - Test context object containing Playwright fixtures.
 * @param {Page} context.page - Playwright page instance.
 */
After(async ({ page }) => {
  if (page !== null) {
    await page.close();
  }
});

/**
 * @description
 * Step to set the current page context by its name.
 *
 * @example
 * Given('web browser is landed on the "Login Page"')
 *
 * @param {string} pageName - Name of the page to initialize from PageRegistry.
 */
Given('web browser is landed on the {string}', async ({ }, pageName: string) => {
  currentPage = PageRegistry.getPageByName(pageName);
  expect(currentPage).not.toBeUndefined();
});

/**
 * @description
 * Reads a value from an environment variable and selects it from a dropdown.
 *
 * @param {string} name - Label text used in the step but not directly used.
 * @param {string} envKey - Environment variable key to read the value from.
 * @param {string} fieldName - The field name of the dropdown element.
 */
When('{string} is read by environment key {string} and selected from dropdown {string}', async ({ }, name: string, envKey: string, fieldName: string) => {
  const fieldLocator: Locator = await currentPage.elements().get(fieldName);
  const value = process.env[envKey];
  await fieldLocator.scrollIntoViewIfNeeded();
  if (value) {
    await fieldLocator.selectOption(value);
  }
})

/**
 * @description
 * Reads a value from an environment variable and enters it into a field.
 *
 * @param {string} name - Label text used in the step but not directly used.
 * @param {string} envKey - Environment variable key to read the value from.
 * @param {string} fieldName - The field name of the input element.
 */
When('{string} is read by environment key {string} and entered in {string}', async ({ }, name: string, envKey: string, fieldName: string) => {
  const value = process.env[envKey];
  const element: Locator = await currentPage.elements().get(fieldName);
  await element.scrollIntoViewIfNeeded();
  await element.fill('');
  if (value) {
    await element.fill(value);
  }
})


/**
 * @description
 * Verifies that the expected text is displayed at a specified field.
 *
 * @example
 * Then('"Welcome" is displayed at "Login Header"')
 *
 * @param {string} text - Expected text to be verified.
 * @param {string} fieldName - Name of the UI field.
 */
Then('{string} is displayed at {string}', async ({ }, text: string, fieldName: string) => {
  const fieldLocator: Locator = await currentPage.elements().get(fieldName);
  await fieldLocator.waitFor({ state: 'visible', timeout: 120000 });
  await fieldLocator.scrollIntoViewIfNeeded();
  await expect(fieldLocator).toHaveText(text);
});

/**
 * @description
 * Asserts that a checkbox or radio button is selected.
 *
 * @param {string} fieldName - The field name representing the checkbox or radio.
 */
Given('{string} is marked as selected', async ({ }, fieldName: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  await element.scrollIntoViewIfNeeded();
  const selected = await element.isChecked();
  expect(selected).toBeTruthy();
});

/**
 * @description
 * Asserts that a checkbox or radio button is deselected.
 *
 * @param {string} fieldName - The field name representing the checkbox or radio.
 */
Given('{string} is marked as deselected', async ({ }, fieldName: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  await element.scrollIntoViewIfNeeded();
  const selected = await element.isChecked();
  expect(selected).toBeFalsy();
});

/**
 * @description
 * Asserts that a UI element is disabled.
 *
 * @param {string} fieldName - The field name representing the UI control.
 */
Given('{string} is disabled', async ({ }, fieldName: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  await element.scrollIntoViewIfNeeded();
  const disabled = await element.isDisabled();
  expect(disabled).toBeTruthy();
});

/**
 * @description
 * Performs a click action on a specified UI element.
 *
 * @param {string} fieldName - The field name of the clickable element.
 */
When('{string} is clicked', async ({ }, fieldName: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  try {
    await element.waitFor({ state: 'visible' });
    await element.scrollIntoViewIfNeeded();
    await element.click();
  } catch (error) {
    await element.click({ force: true });

  }
});

/**
 * @description
 * Asserts that a UI element is enabled.
 *
 * @param {string} fieldName - The field name of the UI element.
 */
Then('{string} is enabled', async ({ }, fieldName: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  await element.scrollIntoViewIfNeeded();
  const enabled = await element.isEnabled();
  expect(enabled).toBeTruthy();
});

/**
 * @description
 * Selects an option from a dropdown by visible text.
 *
 * @param {string} selectText - Text of the dropdown option to select.
 * @param {string} fieldName - The field name representing the dropdown element.
 */
When('{string} is selected from dropdown {string}', async ({ }, selectText: string, fieldName: string) => {
  const dropdown: Locator = await currentPage.elements().get(fieldName);
  await dropdown.scrollIntoViewIfNeeded();
  await dropdown.selectOption(selectText);
});

/**
 * @description
 * Fills a text input field with the given text.
 *
 * @param {string} text - Text to enter in the field.
 * @param {string} fieldName - The field name representing the input.
 */
When('{string} is entered in {string}', async ({ }, text: string, fieldName: string) => {
  const input: Locator = await currentPage.elements().get(fieldName);
  await input.scrollIntoViewIfNeeded();
  await input.fill('');
  await input.fill(text);
});

/**
 * @description
 * Validates that a given text is contained within another element’s text content.
 *
 * @param {string} expectedText - The expected substring.
 * @param {string} fieldName - The field name of the target element.
 */
Then('{string} is contained in the text of {string}', async ({ }, expectedText: string, fieldName: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  await element.scrollIntoViewIfNeeded();
  await expect(element).toBeVisible();
  await expect(element).toContainText(expectedText);
});

/**
 * @description
 * Checks whether an element is visible on the page.
 *
 * @param {string} fieldName - The field name of the UI element.
 */
Then('{string} is visible', async ({ }, fieldName: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  await element.scrollIntoViewIfNeeded();
  const visible = await element.isVisible();
  expect(visible).toBeTruthy();
});

/**
 * @description
 * Checks whether an element is visible on the page.
 *
 * @param {string} fieldName - The field name of the UI element.
 */
Then('{string} is not visible', async ({ }, fieldName: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  expect(element).not.toBeVisible({ timeout: 120000 });
});

/**
 * @description
 * Reloads the current page and waits until all network requests are complete.
 *
 * @param {Object} context - The Cucumber context containing the Playwright `page`.
 */
When('browser is refreshed current page', async ({ page }) => {
  await page.reload({ waitUntil: 'networkidle' });
});

/**
 * @description
 * Selects an option from a dropdown by visible text.
 *
 * @param {string} selectText - Text of the dropdown option to select.
 * @param {string} fieldName - The field name representing the dropdown element.
 */
When('{string} is selected from custom dropdown {string}', async ({ page }, selectText: string, fieldName: string) => {
  const dropdownValue: Locator = await currentPage.elements().get(fieldName);
  await page.waitForLoadState('networkidle');
  const dropdownOption = dropdownValue.filter({ hasText: new RegExp(`^${selectText}$`) });
  await dropdownOption.click();
});

/**
 * @description
 * Selects an option from a dropdown by visible text.
 *
 * @param {string} selectText - Text of the dropdown option to select.
 * @param {string} fieldName - The field name representing the dropdown element.
 */
When('index {int} is selected from custom dropdown {string}', async ({ }, selectIndex: number, fieldName: string) => {
  const dropdownValue: Locator = await currentPage.elements().get(fieldName);
  const dropdownOption = dropdownValue.nth(selectIndex);
  await dropdownOption.scrollIntoViewIfNeeded();
  await dropdownOption.click();
});

/**
 * @description
 * Wait for a specified number of seconds.
 *
 * @param {number} seconds - Number of seconds to wait.
 * @param {string} description - Description of the wait.
 */
When('wait for {int} seconds {string}', async ({ page }, seconds: number, description: string) => {
  await page.waitForTimeout(seconds * 1000);
});

/**
 * @description
 * Navigate to the previous page in browser history.
 */
Then('browser is navigated to previous page', async ({ page }) => {
  await page.goBack();
});

/**
 * @description
 * Verify that an element has a specific CSS property with a given value.
 *
 * @param {string} fieldName - The field name representing the element.
 * @param {string} property - The CSS property to check.
 * @param {string} value - The expected value of the CSS property.
 */
Then('{string} has CSS property {string} with value {string}', async ({ }, fieldName: string, property: string, value: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  await expect(element).toHaveCSS(property, value);
});

/**
 * @description
 * Select a date at a specific index from a date picker.
 *
 * @param {number} index - The index of the date to select.
 * @param {string} fieldName - The field name representing the date picker.
 */
When('date at index {int} is selected from {string}', async ({ }, index: number, fieldName: string) => {
  const dates: Locator = await currentPage.elementsGroup().get(fieldName);
  await dates.nth(index).click();
});


/**
 * @description
 * Store the value of an attribute of an element in test data.
 *
 * @param {string} attr - The attribute name.
 * @param {string} fieldName - The field name representing the element.
 * @param {string} key - The key to store the value in test data.
 */
When('the {string} attribute of {string} is stored in test data key {string}', async ({ }, attr: string, fieldName: string, key: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  const value = await element.getAttribute(attr);
  console.log(`Storing attribute value: ${value} in test data key: ${key}`);
  testData[key] = value;
});

/**
 * @description
 * Read text from an element and store it in test data.
 *
 * @param {string} fieldName - The field name representing the element.
 * @param {string} key - The key to store the text in test data.
 */
When('text is read from {string} and stored into test data key {string}', async ({ }, fieldName: string, key: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  const text = await element.textContent();
  testData[key] = text;
});

/**
 * @description
 * Click an item from a list based on stored test data value.
 *
 * @param {string} value - The value (not used, from test data).
 * @param {string} key - The key in test data.
 * @param {string} listField - The field name of the list.
 */
Then('{string} from test data key {string} is clicked from list {string}', async ({ }, value: string, key: string, listField: string) => {
  const storedValue = testData[key];
  const list: Locator = await currentPage.elements().get(listField);
  const item = list.filter({ hasText: storedValue });
  await item.click();
});

/**
 * @description
 * Read value from test data and verify with text at element.
 *
 * @param {string} expected - Expected text (not used).
 * @param {string} key - The key in test data.
 * @param {string} fieldName - The field name to verify text.
 */
Then('{string} is read from the test data using the key {string} and verified with the text at element {string}', async ({ }, expected: string, key: string, fieldName: string) => {
  const storedValue = testData[key];
  const element: Locator = await currentPage.elements().get(fieldName);
  await expect(element).toContainText(storedValue);
});

/**
 * @description
 * Upload a file at a field.
 *
 * @param {string} filePath - The path to the file to upload.
 * @param {string} fieldName - The field name for file upload.
 */
When('{string} is uploaded at {string}', async ({ }, filePath: string, fieldName: string) => {
  filePath = filePath.replace(/\\/g, path.sep);
  const element: Locator = await currentPage.elements().get(fieldName);
  await element.setInputFiles(filePath);
  const fullPath = path.join(process.cwd(), filePath);
  await element.setInputFiles(fullPath);
});

/**
 * @description
 * Delete available files from a folder.
 *
 * @param {string} folder - The folder name.
 */
Then('available files are deleted from {string} folder', async ({ }, folder: string) => {
  DownloadUtils.deleteAllFiles();  
});

/**
 * @description
 * Verify that a file is downloaded with size greater than specified.
 *
 * @param {string} fileName - The name of the downloaded file.
 * @param {number} size - The minimum size in bytes.
 */
Then('{string} is get downloaded with size greater than {int} bytes', async ({ }, fileName: string, size: number) => {
  expect( DownloadUtils.isFileDownloaded(fileName)).toBeTruthy();
  const fileSize = DownloadUtils.getFileSize(fileName);
  expect(fileSize).toBeGreaterThan(size);
});

/**
 * @description
 * Read value from test data and select from dropdown.
 *
 * @param {string} label - Label (not used).
 * @param {string} key - The key in test data.
 * @param {string} dropdownField - The field name of the dropdown.
 */
When('{string} is read by test data key {string} and selected from dropdown {string}', async ({ }, label: string, key: string, dropdownField: string) => {
  const value = testData[key];
  const dropdown: Locator = await currentPage.elements().get(dropdownField);
  const option = dropdown.filter({ hasText: value });
  await option.click();
});

/**
 * @description
 * Read value from test data and enter in field.
 *
 * @param {string} label - Label (not used).
 * @param {string} key - The key in test data.
 * @param {string} fieldName - The field name to enter text.
 */
When('{string} is read by test data key {string} and entered in {string}', async ({ }, label: string, key: string, fieldName: string) => {
  const value = testData[key];
  const element: Locator = await currentPage.elements().get(fieldName);
  await element.fill(value);
});

/**
 * @description
 * Hover over an element.
 *
 * @param {string} fieldName - The field name to hover.
 */
When('{string} is hovered', async ({ }, fieldName: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  await element.hover();
});

/**
 * @description
 * Verify that an element has an attribute set to a value.
 *
 * @param {string} fieldName - The field name.
 * @param {string} attr - The attribute name.
 * @param {string} value - The expected value.
 */
When('the {string} has {string} attribute set to {string}', async ({ }, fieldName: string, attr: string, value: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  await expect(element).toHaveAttribute(attr, value);
});

/**
 * @description
 * Verify that following text contains at respective elements from data table.
 *
 * @param {DataTable} dataTable - The data table with text and element.
 */
Then('following text contains at respective elements:', async ({ }, dataTable: any) => {
  for (const row of dataTable.hashes()) {
    const element: Locator = await currentPage.elements().get(row.element);
    await expect(element).toContainText(row.text);
  }
});

/**
 * @description
 * Verify the size of a list or elements.
 *
 * @param {number} count - The expected count.
 * @param {string} fieldName - The field name of the elements.
 */
Then('{int} is the size of {string}', async ({ }, count: number, fieldName: string) => {
  const elements: Locator = await currentPage.elements().get(fieldName);
  await expect(elements).toHaveCount(count);
});

/**
 * @description
 * Verify that following text are displayed at a container.
 *
 * @param {string} fieldName - The field name of the container.
 * @param {DataTable} dataTable - The data table with text.
 */
Then('following text are displayed at {string}:', async ({ }, fieldName: string, dataTable: any) => {
  const container: Locator = await currentPage.elements().get(fieldName);
  for (const row of dataTable.hashes()) {
    await expect(container).toContainText(row.text);
  }
});

/**
 * @description
 * Checks the specified checkbox or radio button.
 *
 * @param {string} fieldName - The field name of the element to check.
 */
When('the {string} is checked', async ({ }, fieldName: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
  await element.check();
});

/**
 * @description
 * Verifies that each listed element contains the expected text from the data table.
 *
 * @param {DataTable} dataTable - The data table mapping field names to expected text.
 */
Then('following elements with respective texts are present:', async ({ }, dataTable: DataTable) => {
  var actualMapList: { NAME: string; TEXT: string }[] = [];
  var expectedMapList: { NAME: string; TEXT: string }[] = [];
  dataTable.rows().map(async ([fieldName, expectedText]) => {
    const fieldLocator: Locator = await currentPage.elements().get(fieldName);
    await fieldLocator.waitFor({ state: 'visible' });
    await fieldLocator.textContent().then((text) => {
      actualMapList.push({ NAME: fieldName, TEXT: text ? text.trim() : '' });
      expectedMapList.push({ NAME: fieldName, TEXT: expectedText });
    });
    expect(actualMapList).toStrictEqual(expectedMapList);
  });
});

/**
 * @description
 * Clicks an element to trigger a file download and saves the downloaded file.
 *
 * @param {string} fieldName - The field name of the clickable element.
 * @param {string} fileName - The name of the file to download.
 */
When('the {string} is clicked to download {string}', async ({ page }, fieldName: string, fileName: string) => {
  const element: Locator = await currentPage.elements().get(fieldName);
   // Create folder path
  const downloadDir = path.join(
    process.cwd(),
    'src',
    'test',
    'resources',
    'downloaded_files'
  );

  // Create folder if not exists
  if (!fs.existsSync(downloadDir)) {
    fs.mkdirSync(downloadDir, { recursive: true });
  }

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    element.filter({ hasText: fileName }).first().click()
  ]);
  const filePath = path.join(
    downloadDir,
    download.suggestedFilename()
  );
    await download.saveAs(filePath);

});

/**
 * @description
 * Clicks outside of the current UI element to close overlays or dismiss dialogs.
 */
When('click outside of element', async ({ page }) => {
  await page.mouse.click(10, 10);
});
