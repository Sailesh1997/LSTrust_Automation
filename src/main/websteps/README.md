# Generic web steps

Steps in `web-steps.ts` work on any page. A project only adds page objects and feature files.

## 1. Page object

Put it under `src/test/pages` (or set `WEB_PAGES_DIR`). Mark it with `@webPage`, give it a name and list its elements by name.

```ts
import { Locator, Page } from '@playwright/test';
import { AbstractPage } from '../../main/abstract-page';
import { webPage } from '../../main/web-page';

@webPage
export class LoginPage implements AbstractPage {
  constructor(public page: Page) {}

  name(): string {
    return 'Login Page';
  }

  elements(): Map<string, Locator> {
    return new Map([
      ['EMAIL INPUT', this.page.getByLabel('Email')],
      ['PASSWORD INPUT', this.page.getByLabel('Password')],
      ['SIGN IN BUTTON', this.page.getByRole('button', { name: 'Sign In' })],
      ['ERROR MESSAGE', this.page.getByRole('alert')],
    ]);
  }
}
```

## 2. Feature file

```gherkin
Scenario: A wrong password is refused
  Given the browser opens "/login"
  And the browser is on the "Login Page"
  When "user@example.com" is entered in "EMAIL INPUT"
  And "wrong-password" is entered in "PASSWORD INPUT"
  And "SIGN IN BUTTON" is clicked
  Then "Incorrect username or password." is displayed in "ERROR MESSAGE"
```

## 3. Config

Add `src/main/websteps/**/*.ts` to `steps` in `defineBddConfig` and set `baseURL` in `playwright.config.ts`.

## Steps

`<element>` is a name from `elements()` of the current page. `<page>` is a page object name.

| Area | Step |
|---|---|
| Browser | `the browser opens "<url or path>"` |
| | `the browser is on the "<page>"` |
| | `the page URL contains "<text>"` |
| | `the page is refreshed` |
| | `the browser goes back to the previous page` |
| Actions | `"<element>" is clicked` |
| | `"<element>" is hovered over` |
| | `"<element>" is checked` |
| | `an empty area of the page is clicked` |
| | `"<text>" is entered in "<element>"` |
| | `the environment variable "<NAME>" is entered in "<element>"` |
| | `the test data value "<key>" is entered in "<element>"` |
| | `"<option>" is selected from the dropdown "<element>"` |
| | `the environment variable "<NAME>" is selected from the dropdown "<element>"` |
| | `"<option>" is selected from the custom dropdown "<element>"` |
| | `the option at index <n> is selected from the custom dropdown "<element>"` |
| | `the test data value "<key>" is selected from the custom dropdown "<element>"` |
| | `the item with the test data value "<key>" is clicked in the list "<element>"` |
| | `the date at index <n> is selected in "<element>"` |
| | `the test waits <n> seconds for "<reason>"` |
| Checks | `"<element>" is visible` / `is not visible` |
| | `"<element>" is enabled` / `is disabled` |
| | `"<element>" is marked as selected` / `is marked as deselected` |
| | `"<text>" is displayed in "<element>"` (whole text) |
| | `"<text>" is contained in the text of "<element>"` |
| | `the number of "<element>" is <n>` |
| | `"<element>" has the attribute "<name>" set to "<value>"` |
| | `"<element>" has the CSS property "<name>" set to "<value>"` |
| | `each element displays its text:` (table: element, text) |
| | `each element contains its text:` (table: element, text) |
| | `the following texts are displayed in "<element>":` (table: text) |
| Test data | `the text of "<element>" is stored as "<key>"` |
| | `the attribute "<name>" of "<element>" is stored as "<key>"` |
| | `"<element>" contains the test data value "<key>"` |
| Files | `"<file path>" is uploaded to "<element>"` |
| | `"<element>" is clicked to download "<file name>"` |
| | `"<file name>" is downloaded with a size greater than <n> bytes` |
| | `all downloaded files are deleted` |

Test data is kept for one scenario. A project can replace its own placeholders in step values with `setValueResolver`.
