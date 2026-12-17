import fs from 'fs';
import path from 'path';
import { APIResponse, Page, Request, TestInfo } from '@playwright/test';
import { runId } from './test-data';

/**
 * DEV sits behind a CloudFront firewall that answers "403 - Request blocked" when one address sends too many
 * requests in a few minutes. Two things keep the suite under that limit and help it recover when it is hit:
 *
 * 1. Static files: every scenario starts a new browser with an empty cache, so it downloaded the portal's
 *    scripts, styles, fonts and images again. Those files are versioned (a new release gets new file names),
 *    so the first copy of each is kept in memory and served to later scenarios of the same worker.
 * 2. Blocked requests: a page, file or API call that gets the 403 is retried within the navigation timeout. The
 *    firewall answers before the request reaches the portal, so repeating it (even a save) is safe. If it is still
 *    blocked, the time is recorded and the next scenario waits until the firewall has cooled down. A request that
 *    fails on the network (e.g. "network changed") is retried the same way.
 * 3. Optional firewall exemption: when DEV_FIREWALL_HEADER is set ("Header-Name: value", agreed with the DEV team
 *    and stored as a secret), it is added to the portal's own requests only, never to other sites, so the DEV
 *    firewall can leave the test traffic out of its rate limit.
 */

/** Waits before re-trying a blocked request: 10s + 20s stays inside the 60s navigation timeout. */
const RETRY_WAITS_MS = [10_000, 20_000];

/** After a request stays blocked, the next scenario waits this long from the block before it starts. */
const COOL_DOWN_MS = 180_000;

const STATIC_TYPES = new Set(['script', 'stylesheet', 'font', 'image']);
/** Portal requests that are routed: pages, static files, API calls and the rest ("other", e.g. the web manifest). */
const ROUTED_TYPES = new Set(['document', 'xhr', 'fetch', 'other', ...STATIC_TYPES]);
/** API calls such as a census upload can take a while; the default route.fetch limit (30s) is too short for them. */
const FETCH_TIMEOUT_MS = 120_000;

/** The firewall exemption header from DEV_FIREWALL_HEADER ("Name: value"), or undefined when it is not set. */
function firewallHeader(): [string, string] | undefined {
  const raw = process.env.DEV_FIREWALL_HEADER?.trim();
  const i = raw ? raw.indexOf(':') : -1;
  if (!raw || i <= 0) return undefined;
  return [raw.slice(0, i).trim().toLowerCase(), raw.slice(i + 1).trim()];
}
const MAX_CACHED_BYTES = 200 * 1024 * 1024;
/** File names that carry a build hash with at least one digit, e.g. main-4f2a91c7.js or app.3e8b12d9a.css. */
const HASHED_FILE = /[.-](?=[0-9A-Za-z_-]*\d)[0-9A-Za-z_-]{8,}\.(?:m?js|css|woff2?|ttf|otf|svg|png|jpe?g|gif|webp|ico)$/i;

interface CachedFile {
  status: number;
  headers: Record<string, string>;
  body: Buffer;
}

/** Kept for the life of the worker process, so it is shared by the scenarios that worker runs. */
const staticFiles = new Map<string, CachedFile>();
let cachedBytes = 0;

function portalHost(): string | undefined {
  try {
    return new URL(process.env.LSTRUST_BASE_URL ?? '').host;
  } catch {
    return undefined;
  }
}

function blockFile(): string {
  return path.resolve(process.cwd(), 'reports/run-state', `${runId()}-dev-firewall.json`);
}

/** Stored in a file, not in memory: Playwright starts a new worker after a failed test. */
function recordBlock(): void {
  fs.mkdirSync(path.dirname(blockFile()), { recursive: true });
  fs.writeFileSync(blockFile(), JSON.stringify({ blockedAt: Date.now() }));
}

function lastBlockedAt(): number {
  try {
    return Number(JSON.parse(fs.readFileSync(blockFile(), 'utf-8')).blockedAt) || 0;
  } catch {
    return 0;
  }
}

function isBlocked(response: APIResponse, body: Buffer): boolean {
  return response.status() === 403 && body.toString('utf-8').includes('Request blocked');
}

function isVersionedStaticFile(request: Request, response: APIResponse): boolean {
  if (request.method() !== 'GET' || !STATIC_TYPES.has(request.resourceType()) || response.status() !== 200) return false;
  const url = new URL(request.url());
  if (url.host !== portalHost()) return false;
  const cacheControl = (response.headers()['cache-control'] ?? '').toLowerCase();
  if (/no-store|no-cache|private/.test(cacheControl)) return false;
  const maxAge = Number(cacheControl.match(/max-age=(\d+)/)?.[1] ?? 0);
  return cacheControl.includes('immutable') || maxAge >= 3600 || HASHED_FILE.test(url.pathname);
}

/**
 * Headers for replaying a cached file. The stored body is the complete, decoded file, so the headers that describe
 * how the original bytes travelled (compression, length, chunking, connection) are left out: replaying them would
 * make the browser misread the file.
 */
const TRANSPORT_HEADERS = new Set(['content-encoding', 'content-length', 'transfer-encoding', 'connection', 'keep-alive']);
function replayHeaders(response: APIResponse): Record<string, string> {
  return Object.fromEntries(Object.entries(response.headers()).filter(([name]) => !TRANSPORT_HEADERS.has(name.toLowerCase())));
}

/** Routes the page's DEV requests: versioned static files come from the cache, blocked or failed requests are retried. */
export async function routeDevRequests(page: Page): Promise<void> {
  await page.route(
    (url) => url.protocol === 'https:',
    async (route) => {
      const request = route.request();
      const type = request.resourceType();
      // Only the portal's own requests are handled; other sites (fonts, analytics) go straight through.
      if (new URL(request.url()).host !== portalHost() || !ROUTED_TYPES.has(type)) return route.fallback();
      try {
        const cached = request.method() === 'GET' ? staticFiles.get(request.url()) : undefined;
        if (cached) return await route.fulfill(cached);

        const exemption = firewallHeader();
        const headers = exemption ? { ...(await request.allHeaders()), [exemption[0]]: exemption[1] } : undefined;
        for (let attempt = 0; ; attempt++) {
          let response: APIResponse;
          try {
            response = await route.fetch({ headers, timeout: FETCH_TIMEOUT_MS });
          } catch (e) {
            // The scenario ended, or the page moved on, while the request was in flight: nothing is waiting for the answer any more.
            if (page.isClosed() || /has been (closed|disposed)/i.test(String(e))) return;
            if (attempt >= RETRY_WAITS_MS.length) return await route.abort('failed');
            console.warn(`Request to ${request.url()} failed (${String(e).split('\n')[0].slice(0, 80)}) - retrying in ${RETRY_WAITS_MS[attempt] / 1000}s`);
            await new Promise((r) => setTimeout(r, RETRY_WAITS_MS[attempt]));
            continue;
          }
          const body = await response.body();
          if (!isBlocked(response, body)) {
            if (isVersionedStaticFile(request, response) && cachedBytes + body.length <= MAX_CACHED_BYTES) {
              staticFiles.set(request.url(), { status: response.status(), headers: replayHeaders(response), body });
              cachedBytes += body.length;
            }
            return await route.fulfill({ response, body });
          }
          if (attempt >= RETRY_WAITS_MS.length) {
            recordBlock();
            return await route.fulfill({ response, body });
          }
          const wait = RETRY_WAITS_MS[attempt];
          console.warn(`DEV firewall blocked ${request.url()} - retrying in ${wait / 1000}s (attempt ${attempt + 1}/${RETRY_WAITS_MS.length})`);
          await new Promise((r) => setTimeout(r, wait));
        }
      } catch (e) {
        // The scenario ended (page closed) or the page moved on while this request was waiting; there is nothing left to answer.
        if (page.isClosed() || /has been (closed|disposed)/i.test(String(e))) return;
        throw e;
      }
    },
  );
}

/**
 * When DEV blocked a request recently, waits until COOL_DOWN_MS have passed since then before the scenario goes on.
 * The scenario's time limit is extended by the wait, so the pause itself never fails it.
 */
export async function waitForFirewallCoolDown(testInfo: TestInfo): Promise<void> {
  const remaining = lastBlockedAt() + COOL_DOWN_MS - Date.now();
  if (remaining <= 0) return;
  testInfo.setTimeout(testInfo.timeout + remaining);
  console.warn(`DEV firewall blocked this run recently - waiting ${Math.ceil(remaining / 1000)}s before "${testInfo.title}".`);
  await new Promise((r) => setTimeout(r, remaining));
}

/**
 * Explains a failed wait. When the page on screen is the DEV firewall's "403 Request blocked" page, the error says
 * so (instead of "element not found") and the block is recorded, so the next scenario waits for the cool-down.
 * Otherwise the address of the page that was open is added to the error.
 */
export async function explainFailedWait(page: Page, error: unknown): Promise<Error> {
  const original = error instanceof Error ? error : new Error(String(error));
  if (page.isClosed()) return original;
  const blocked = await page.getByText('Request blocked', { exact: false }).first().isVisible().catch(() => false);
  if (blocked) {
    recordBlock();
    return new Error(`DEV firewall blocked the page (403 "Request blocked") at ${page.url()}. This is the DEV rate limit, not a portal defect.\n${original.message}`);
  }
  original.message = `${original.message}\nPage open at the time: ${page.url()}`;
  return original;
}
