import fs from 'fs';
import path from 'path';
import { APIResponse, Page, Request, TestInfo } from '@playwright/test';
import { runId } from '../../../main/support/run-data';

/**
 * DEV firewall returns "403 Request blocked" when too many requests come from one address.
 * - Versioned static files and page data are cached in memory per worker.
 * - Blocked or failed requests are retried; after a block the next scenario waits for a cool-down.
 * - DEV_FIREWALL_HEADER (optional) is added to portal requests only.
 */

/** Retry waits for a blocked request (fits in the 60s navigation timeout). */
const RETRY_WAITS_MS = [10_000, 20_000];

/** Wait before the next scenario after a block. */
const COOL_DOWN_MS = 180_000;

const STATIC_TYPES = new Set(['script', 'stylesheet', 'font', 'image']);
/** Request types that are routed. */
const ROUTED_TYPES = new Set(['document', 'xhr', 'fetch', 'other', ...STATIC_TYPES]);
/** route.fetch timeout; uploads can take longer than the 30s default. */
const FETCH_TIMEOUT_MS = 120_000;

/** DEV_FIREWALL_HEADER as [name, value], or undefined. */
function firewallHeader(): [string, string] | undefined {
  const raw = process.env.DEV_FIREWALL_HEADER?.trim();
  const i = raw ? raw.indexOf(':') : -1;
  if (!raw || i <= 0) return undefined;
  return [raw.slice(0, i).trim().toLowerCase(), raw.slice(i + 1).trim()];
}
const MAX_CACHED_BYTES = 200 * 1024 * 1024;
/** Hashed file names, e.g. main-4f2a91c7.js. */
const HASHED_FILE = /[.-](?=[0-9A-Za-z_-]*\d)[0-9A-Za-z_-]{8,}\.(?:m?js|css|woff2?|ttf|otf|svg|png|jpe?g|gif|webp|ico)$/i;

interface CachedFile {
  status: number;
  headers: Record<string, string>;
  body: Buffer;
}

/** Shared by all scenarios of the worker. */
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

/** Saved to a file because a failed test restarts the worker. */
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

/** Page data the portal prefetches for every menu link on each page; it only changes with a new DEV build. */
function isPageData(request: Request, response: APIResponse): boolean {
  if (request.method() !== 'GET' || response.status() !== 200) return false;
  const url = new URL(request.url());
  return url.host === portalHost() && /^\/page-data\/.+\.json$/.test(url.pathname);
}

/** Response headers for a cached file, without transport headers. */
const TRANSPORT_HEADERS = new Set(['content-encoding', 'content-length', 'transfer-encoding', 'connection', 'keep-alive']);
function replayHeaders(response: APIResponse): Record<string, string> {
  return Object.fromEntries(Object.entries(response.headers()).filter(([name]) => !TRANSPORT_HEADERS.has(name.toLowerCase())));
}

/** Serves cached static files and retries blocked or failed requests. */
export async function routeDevRequests(page: Page): Promise<void> {
  await page.route(
    (url) => url.protocol === 'https:',
    async (route) => {
      const request = route.request();
      const type = request.resourceType();
      // Only portal requests are handled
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
            // Page closed or moved on, nothing to answer
            if (page.isClosed() || /has been (closed|disposed)/i.test(String(e))) return;
            if (attempt >= RETRY_WAITS_MS.length) return await route.abort('failed');
            console.warn(`Request to ${request.url()} failed (${String(e).split('\n')[0].slice(0, 80)}) - retrying in ${RETRY_WAITS_MS[attempt] / 1000}s`);
            await new Promise((r) => setTimeout(r, RETRY_WAITS_MS[attempt]));
            continue;
          }
          const body = await response.body();
          if (!isBlocked(response, body)) {
            if ((isVersionedStaticFile(request, response) || isPageData(request, response)) && cachedBytes + body.length <= MAX_CACHED_BYTES) {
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
        // Page closed or moved on, nothing to answer
        if (page.isClosed() || /has been (closed|disposed)/i.test(String(e))) return;
        throw e;
      }
    },
  );
}

/** Waits for the cool-down after a recent block; extends the test timeout by the wait. */
export async function waitForFirewallCoolDown(testInfo: TestInfo): Promise<void> {
  const remaining = lastBlockedAt() + COOL_DOWN_MS - Date.now();
  if (remaining <= 0) return;
  testInfo.setTimeout(testInfo.timeout + remaining);
  console.warn(`DEV firewall blocked this run recently - waiting ${Math.ceil(remaining / 1000)}s before "${testInfo.title}".`);
  await new Promise((r) => setTimeout(r, remaining));
}

/** Adds the firewall block or the open page URL to a failed wait error. */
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
