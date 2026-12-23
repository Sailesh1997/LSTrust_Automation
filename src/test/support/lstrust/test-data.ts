import fs from 'fs';
import path from 'path';
import { mailboxAlias, portalAdmin } from './credentials';
import { saveRunData } from '../../../main/support/run-data';

export type DataSet = Record<string, any>;

const pad = (n: number) => String(n).padStart(2, '0');
const mdy = (d: Date) => `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`;

/** Run name, YYMMDD-HHmmss, e.g. 261217-191230. */
export function runId(): string {
  return process.env.LSTRUST_RUN_ID ?? 'local';
}

/** Start of the count behind runDigits(). */
const RUN_NUMBER_EPOCH = Date.UTC(2026, 0, 1);

/**
 * 8-digit number unique to this run, for fixed-length fields (NPN, TIN, SSN).
 * Old DDMM-HHmm run names keep their old digits.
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

/** Run state is kept per test data set so chained features don't overwrite each other. */
let stateScope = 'default';

export function loadDataSet(name: string): DataSet {
  stateScope = name;
  return readDataSet(name);
}

/** Reads a test data set without changing the run state in use. */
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
 * Saves values for later scenarios of this run.
 * Pass userStatusChanged when a user's status changes, so saved sessions are dropped.
 */
export function saveRunState(values: Record<string, any>, options: { userStatusChanged?: boolean } = {}): void {
  const f = stateFile();
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify({ ...readRunState(), ...values }, null, 1));
  // Also kept as run data, e.g. {data:group-onboarding.groupId}, for features on the web steps
  for (const [key, value] of Object.entries(values)) {
    if (value !== null && typeof value !== 'object') saveRunData(`${stateScope}.${key}`, String(value));
  }
  if (options.userStatusChanged) fs.rmSync(sessionDir(), { recursive: true, force: true });
}
