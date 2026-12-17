import fs from 'fs';
import path from 'path';
import { mailboxAlias, portalAdmin } from './credentials';

export type DataSet = Record<string, any>;

const pad = (n: number) => String(n).padStart(2, '0');
const mdy = (d: Date) => `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`;

/**
 * The run's name, set once per run in playwright.config.ts: YYMMDD-HHmmss, e.g. 261217-191230. It contains the year
 * and the seconds, so it never comes back and two runs started in the same minute still differ.
 */
export function runId(): string {
  return process.env.LSTRUST_RUN_ID ?? 'local';
}

/** Start of the count behind runDigits(). */
const RUN_NUMBER_EPOCH = Date.UTC(2026, 0, 1);

/**
 * An 8-digit number for this run, for fields with a fixed length (NPN = prefix + 8 digits, TIN and SSN = 1 + 8
 * digits). It counts 10-second steps since 1 January 2026, so it does not repeat for 31 years. A run name in the
 * older DDMM-HHmm form keeps its old digits, so an earlier run can still be continued with LSTRUST_RUN_ID.
 */
export function runDigits(): string {
  const id = runId();
  const m = id.match(/^(\d{2})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})$/);
  if (!m) return id.replace(/\D/g, '');
  const [yy, mo, dd, hh, mi, ss] = m.slice(1).map(Number);
  const steps = Math.floor((Date.UTC(2000 + yy, mo - 1, dd, hh, mi, ss) - RUN_NUMBER_EPOCH) / 10_000);
  return String(steps).padStart(8, '0');
}

export function resolveString(value: string): string {
  const id = runId();
  const digits = runDigits();
  let out = value
    .replace(/\{RUN\}/g, id)
    .replace(/\{RUN_DIGITS\}/g, digits)
    .replace(/\{RUN_LETTERS\}/g, digits.split('').map((c) => String.fromCharCode(97 + Number(c))).join(''))
    .replace(/\{DATE([+-])(\d+)\}/g, (_m, sign, n) => {
      const d = new Date();
      d.setDate(d.getDate() + (sign === '-' ? -1 : 1) * Number(n));
      return mdy(d);
    })
    .replace(/\{DAY(\d{1,2})_OF_MONTH\+(\d+)\}/g, (_m, day, n) => {
      const d = new Date();
      return mdy(new Date(d.getFullYear(), d.getMonth() + Number(n), Number(day)));
    })
    .replace(/\{(FIRST|MID)_OF_MONTH\+(\d+)\}/g, (_m, which, n) => {
      const d = new Date();
      return mdy(new Date(d.getFullYear(), d.getMonth() + Number(n), which === 'FIRST' ? 1 : 15));
    })
    .replace(/\{YEAR([+-]\d+)?\}/g, (_m, n) => String(new Date().getFullYear() + Number(n ?? 0)))
    .replace(/\{ENV:([A-Z0-9_]+)\}/g, (_m, name) => process.env[name] ?? '');
  out = out.replace(/\{PORTAL_ADMIN_EMAIL\}/g, () => portalAdmin().email);
  out = out.replace(/\{MAILBOX:([^}]+)\}/g, (_m, tag) => mailboxAlias(tag));
  return out;
}

function resolve(value: any): any {
  if (typeof value === 'string') return resolveString(value);
  if (Array.isArray(value)) return value.map(resolve);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([k]) => !k.startsWith('_')).map(([k, v]) => [k, resolve(v)]));
  }
  return value;
}

/**
 * Run state is kept per test-data set, so chained features (each loads its own set in the Background)
 * never overwrite each other's agent, group or consumer when they run in the same run.
 */
let stateScope = 'default';

export function loadDataSet(name: string): DataSet {
  stateScope = name;
  return readDataSet(name);
}

/**
 * Reads a test-data set without changing which run state the feature uses. A feature that continues another one
 * (Proposals continues Producer Onboarding) loads that feature's set first, then adds its own with this.
 */
export function readDataSet(name: string): DataSet {
  const env = process.env.ENV ?? 'dev';
  const file = path.resolve(process.cwd(), 'src/test/resources/test-data/lstrust', env, `${name}.json`);
  if (!fs.existsSync(file)) throw new Error(`Test data set "${name}" not found for ENV "${env}" (${file}).`);
  return resolve(JSON.parse(fs.readFileSync(file, 'utf-8')));
}

/** Name of the test-data set loaded by the current feature (used to keep generated files apart). */
export function dataSetName(): string {
  return stateScope;
}

export function dataValue(data: DataSet, key: string): any {
  const value = key.split(/\.|\[(\d+)\]/).filter((k) => k !== undefined && k !== '').reduce((o: any, k) => (o == null ? undefined : o[k]), data);
  if (value === undefined || value === null || value === '') throw new Error(`Test data key "${key}" is empty or not loaded.`);
  return value;
}

function stateFile(): string {
  return path.resolve(process.cwd(), 'reports/run-state', `${runId()}-${stateScope}.json`);
}

export function readRunState(): Record<string, any> {
  const f = stateFile();
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf-8')) : {};
}

/** Folder with the browser sessions saved for reuse in this run and feature (see session-cache.ts). */
export function sessionDir(): string {
  return path.resolve(process.cwd(), 'reports/.auth', `${runId()}-${stateScope}`);
}

/**
 * Records values for later scenarios of this run. Pass `userStatusChanged` for a milestone that changes what a user's
 * login carries (account activated, onboarding done, set-up complete...): the saved sessions are then dropped, so the
 * next sign-in of each user is a real one. Other values (ids, emails, timestamps) keep the saved sessions.
 */
export function saveRunState(values: Record<string, any>, options: { userStatusChanged?: boolean } = {}): void {
  const f = stateFile();
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify({ ...readRunState(), ...values }, null, 1));
  if (options.userStatusChanged) fs.rmSync(sessionDir(), { recursive: true, force: true });
}
