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

In `playwright.config.ts`, add `src/main/fixtures.ts` and `src/main/websteps/**/*.ts` to `steps` in `defineBddConfig`, and set `baseURL`.
Every test gets the `webSteps` fixture, which loads all `@webPage` classes. Two page objects with the same name stop the run.

| Variable | Used for |
|---|---|
| `RUN_ID` | Name of the run, as `YYMMDD-HHMMSS` (the default is the start time). Values stored in one run are kept in `reports/run-data/<RUN_ID>.json`, so later features of the same run can read them. |
| `WEB_PAGES_DIR` | Folder of the page objects (default `src/test/pages`). |
| `MAILBOX_USER`, `MAILBOX_APP_PASSWORD`, `MAILBOX_IMAP_HOST` | IMAP mailbox for the email steps. `TEST_MAILBOX` overrides the address used for `{EMAIL:tag}`. |

## Values

Any quoted value in a step can hold these placeholders.

| Placeholder | Becomes |
|---|---|
| `{RUN}` | The run id |
| `{RUN_DIGITS}` / `{RUN_DIGITS:n}` | 8 digits unique to the run, or the last `n` of them |
| `{RUN_LETTERS}` | The same 8 digits as letters (0 is a) |
| `{ENV:NAME}` | The environment variable `NAME` |
| `{EMAIL:tag}` | `mailbox+tag@domain` of the test mailbox |
| `{data:key}` / `{data:key\|FORMAT}` | A value stored earlier in the run, a date can be reformatted |
| `{data:key+n\|FORMAT}` | A stored date plus `n` days |
| `{DATE+n\|FORMAT}` | Today plus `n` days (`-n` for the past) |
| `{FIRST_OF_MONTH+n\|FORMAT}` | First day of the month, `n` months ahead |
| `{MID_OF_MONTH+n\|FORMAT}` | 15th of the month, `n` months ahead |
| `{DAYd_OF_MONTH+n\|FORMAT}` | Day `d` of the month `n` months ahead (`DAY0` is the last day of the month before) |
| `{YEAR+n}` | The year, `n` years ahead |

Date formats use `YYYY`, `MMMM`, `MMM`, `MM`, `M`, `DD`, `D`. The default is `MM/DD/YYYY`.

## Steps

`<element>` is a name from `elements()` of the current page. `<page>` is a page object name. Element names are exact.

| Area | Step |
|---|---|
| Browser | `the browser opens "<url or path>"` |
| | `the browser is on the "<page>"` |
| | `the page URL contains "<text>"` (waits up to 90 s) / `does not contain "<text>"` |
| | `the page is refreshed` |
| | `the page is refreshed until "<element>" is visible` (every 15 s, up to 5 min) |
| | `the browser goes back to the previous page` |
| Sign-in | `"<email>" signs in at "<path>" with the password from "<ENV NAME>"` (needs `EMAIL INPUT`, `PASSWORD INPUT`, `SIGN IN BUTTON`, `SIGNED IN MARKER` on the current page; the session is saved per run) |
| | `the saved browser sessions are cleared` |
| Actions | `"<element>" is clicked` / `is double-clicked` / `is hovered over` |
| | `"<element>" is clicked until the page URL contains "<text>"` |
| | `"<element>" is clicked until "<element>" is visible` |
| | `"<element>" is checked` / `is unchecked` |
| | `an empty area of the page is clicked` |
| | `whenever "<element>" appears, "<element>" is clicked` (pop-ups that come at any time) |
| | `"<text>" is entered in "<element>"` (fill) / `"<text>" is typed in "<element>"` (key by key) |
| | `"<element>" is cleared` |
| | `the key "<key>" is pressed in "<element>"` |
| | `the environment variable "<NAME>" is entered in "<element>"` (never shown in reports) |
| | `these values are entered:` (table: element, value) |
| | `"<option>" is selected from the dropdown "<element>"` (native select) |
| | `"<option>" is selected from the custom dropdown "<element>"` |
| | `"<text>" is typed and chosen in "<element>"` (search and pick) |
| | `the option at index <n> is selected from the custom dropdown "<element>"` |
| | `the item "<text>" is clicked in the list "<element>"` |
| | `all items of "<list>" are removed by clicking "<select all>" and then "<delete>"` (add a third button for a confirm dialog: `by clicking "<a>", "<b>" and "<c>"`) |
| | `"<element>" is clicked in the item of "<list>" with the text "<text>"` (e.g. the menu button of one row) |
| | `the code "<code>" is entered in "<element>"` (one box, or one character per box) |
| | `"<element>" is scrolled to the end` (documents that must be read to the bottom) |
| | `the test waits <n> seconds for "<reason>"` |
| Checks | `"<element>" is visible` / `is not visible` |
| | `"<element>" is visible within <n> seconds` / `"<element>" is enabled within <n> seconds` (for slow results such as a file being processed) |
| | `"<element>" is enabled` / `is disabled` / `is editable` |
| | `"<element>" is marked as selected` / `is marked as deselected` |
| | `"<text>" is displayed in "<element>"` (whole text) |
| | `"<text>" is contained in the text of "<element>"` / `is not contained in the text of` |
| | `"<element>" has the value "<value>"` / `"<text>" is contained in the value of "<element>"` / `is not contained in the value of` |
| | `"<element>" has a value` (not empty) |
| | `"<element>" contains a number` |
| | `the item of "<list>" with the text "<text>" contains "<text>"` |
| | `item <n> of "<list>" contains "<text>"` (counts from 1) |
| | `the page shows the text "<text>"` / `does not show the text` |
| | `the page shows these texts:` (table: text) |
| | `the number of "<element>" is <n>` |
| | `the number of "<element>" is more than <n>` |
| | `every item of "<list>" contains "<text>"` / `every item of "<list>" is one of:` (table: text; fails when the list is empty) |
| | `the clipboard contains "<text>"` (after a Copy button) |
| | `"<element>" has the attribute "<name>" set to "<value>"` |
| | `"<element>" has the CSS property "<name>" set to "<value>"` |
| | `each element displays its text:` / `each element contains its text:` (table: element, text) |
| | `the items of "<list>" are, in order:` (table: text) |
| | `the following texts are displayed in "<element>":` (table: text) |
| | `a screenshot "<name>" is attached` |
| Run data | `the text of "<element>" is stored as "<key>"` / `the value of "<element>" is stored as "<key>"` |
| | `the attribute "<name>" of "<element>" is stored as "<key>"` |
| | `the part of the text of "<element>" matching "<regex>" is stored as "<key>"` |
| | `the last part of the page URL is stored as "<key>"` |
| | `"<value>" is stored as "<key>"` |
| | `the texts of "<list>" are stored as "<key>"` / `the texts of "<list>" are the ones stored as "<key>"` |
| | `"<key>" was stored earlier in this run` (skips the scenario when missing) |
| | `"<key>" has not been stored yet in this run` (fails when already done, so a retry cannot create a duplicate) |
| Files | `"<file path>" is uploaded to "<element>"` |
| | `the Excel file "<name>" is created with these rows:` / `the Excel file "<name>" with the sheet "<sheet>" is created with these rows:` (whole numbers become numbers, MM-DD-YYYY and MM/DD/YYYY become dates) |
| | `the Excel file "<name>" is uploaded to "<element>"` |
| | `"<element>" is clicked to download the file "<name>"` |
| | `the downloaded file "<name>" is larger than <n> bytes` |
| | `the Excel file "<name>" contains these texts:` |
| Email | `an email with the subject "<subject>" is received by "<address>"` |
| | `a new email with the subject "<subject>" is received by "<address>"` (only one sent after the scenario started, e.g. a resent invitation) |
| | `the email with the subject "<subject>" to "<address>" contains "<text>"` |
| | `the email with the subject "<subject>" to "<address>" has these attachments:` (table: file) |
| | `the link with "<text>" in the email with the subject "<subject>" to "<address>" is opened` |
| | `the code emailed to "<address>" is entered in "<element>"` (one box, or one character per box) |

A project can add its own placeholders with `setValueResolver`.
