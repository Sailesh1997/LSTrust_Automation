import { createBdd, test as base } from 'playwright-bdd';
import { createWebSteps, WebSteps } from './websteps/web-steps';

/** The test with the web steps; every step file of a project uses it. */
export const test = base.extend<{ webSteps: WebSteps }>({
  webSteps: [async ({ page }, use, testInfo) => use(await createWebSteps(page, testInfo)), { auto: true }],
});

/** For project hooks, e.g. Before(async ({ page }) => ...). */
export const { Before, After } = createBdd(test);
