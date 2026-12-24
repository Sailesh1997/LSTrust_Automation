import { test } from '../../../main/fixtures';
import { createBdd } from 'playwright-bdd';
import { routeDevRequests, waitForFirewallCoolDown } from '../../support/lstrust/dev-network';

const { Before } = createBdd(test);

/** DEV network handling for every scenario: waits out a firewall block and routes the DEV requests. */
Before(async ({ page, $testInfo }) => {
  await waitForFirewallCoolDown($testInfo);
  await routeDevRequests(page);
});
