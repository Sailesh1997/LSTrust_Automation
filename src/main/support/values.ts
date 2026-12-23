import { runDataValue, runId } from './run-data';

/**
 * Placeholders that can be used in any step value:
 *   {RUN}                 run id, e.g. 261224-013000 (unique values per run)
 *   {RUN_DIGITS}          8 digits unique to the run, for numeric fields; {RUN_DIGITS:4} is the last 4
 *   {RUN_LETTERS}         the same 8 digits as letters (0 is a), for fields that take only letters
 *   {DATE+n} / {DATE-n}   today plus or minus n days, MM/DD/YYYY
 *   {FIRST_OF_MONTH+n}    1st of the month n months ahead
 *   {MID_OF_MONTH+n}      15th of the month n months ahead
 *   {DAYd_OF_MONTH+n}     day d of the month n months ahead
 *   {YEAR} / {YEAR+n}     the year, or n years ahead
 *   A date can have a format after "|", e.g. {FIRST_OF_MONTH+2|MMM D, YYYY} is "Feb 1, 2027"
 *   (YYYY, MMMM, MMM, MM, M, DD, D). Day 0 is the last day of the month before: {DAY0_OF_MONTH+1}
 *   {ENV:NAME}            environment variable NAME
 *   {EMAIL:tag}           address tag of the test mailbox: name+tag@domain (TEST_MAILBOX)
 *   {data:key}            value stored earlier in the run; a stored date can have a format: {data:key|MMM D, YYYY}
 *   {data:key+n}          a stored date plus n days, e.g. {data:startDate+30|MM/DD/YYYY}
 */

const pad = (n: number) => String(n).padStart(2, '0');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Formats a date; the default is MM/DD/YYYY. */
function formatDate(d: Date, format = 'MM/DD/YYYY'): string {
  const parts: Record<string, string> = {
    YYYY: String(d.getFullYear()), MMMM: MONTHS[d.getMonth()], MMM: MONTHS[d.getMonth()].slice(0, 3),
    MM: pad(d.getMonth() + 1), M: String(d.getMonth() + 1), DD: pad(d.getDate()), D: String(d.getDate()),
  };
  return format.replace(/YYYY|MMMM|MMM|MM|M|DD|D/g, (token) => parts[token]);
}

/** A stored date: MM/DD/YYYY or an ISO time. */
function parseDate(value: string): Date {
  const m = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const d = m ? new Date(Number(m[3]), Number(m[1]) - 1, Number(m[2])) : new Date(value);
  if (isNaN(d.getTime())) throw new Error(`"${value}" is not a date`);
  return d;
}

const monthDay = (months: number, day: number) => new Date(new Date().getFullYear(), new Date().getMonth() + months, day);

/** 8 digits that change every 10 seconds, so each run has its own. */
export function runDigits(): string {
  const m = runId().match(/^(\d{2})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})$/);
  if (!m) return runId().replace(/\D/g, '').padStart(8, '0').slice(-8);
  const [yy, mo, dd, hh, mi, ss] = m.slice(1).map(Number);
  const steps = Math.floor((Date.UTC(2000 + yy, mo - 1, dd, hh, mi, ss) - Date.UTC(2026, 0, 1)) / 10_000);
  return String(steps).padStart(8, '0');
}

export function mailboxAddress(tag: string): string {
  const base = process.env.TEST_MAILBOX || process.env.MAILBOX_USER;
  if (!base) throw new Error('TEST_MAILBOX or MAILBOX_USER is not set');
  const [local, domain] = base.split('@');
  return `${local.split('+')[0]}+${tag}@${domain}`;
}

let projectResolver: (value: string) => string = (value) => value;

/** Lets a project add its own placeholders; they are replaced before the ones above. */
export function setValueResolver(resolver: (value: string) => string): void {
  projectResolver = resolver;
}

export function resolveValue(value: string): string {
  return projectResolver(value)
    .replace(/\{RUN\}/g, runId())
    .replace(/\{RUN_DIGITS(?::(\d))?\}/g, (_m, n) => (n ? runDigits().slice(-Number(n)) : runDigits()))
    .replace(/\{RUN_LETTERS\}/g, () => runDigits().replace(/\d/g, (c) => String.fromCharCode(97 + Number(c))))
    .replace(/\{DATE([+-])(\d+)(?:\|([^}]+))?\}/g, (_m, sign, n, format) => {
      const d = new Date();
      d.setDate(d.getDate() + (sign === '-' ? -1 : 1) * Number(n));
      return formatDate(d, format);
    })
    .replace(/\{FIRST_OF_MONTH\+(\d+)(?:\|([^}]+))?\}/g, (_m, n, format) => formatDate(monthDay(Number(n), 1), format))
    .replace(/\{MID_OF_MONTH\+(\d+)(?:\|([^}]+))?\}/g, (_m, n, format) => formatDate(monthDay(Number(n), 15), format))
    .replace(/\{DAY(\d{1,2})_OF_MONTH\+(\d+)(?:\|([^}]+))?\}/g, (_m, day, n, format) => formatDate(monthDay(Number(n), Number(day)), format))
    .replace(/\{YEAR([+-]\d+)?\}/g, (_m, n) => String(new Date().getFullYear() + Number(n ?? 0)))
    .replace(/\{ENV:([A-Za-z0-9_]+)\}/g, (_m, name) => process.env[name] ?? '')
    .replace(/\{EMAIL:([^}]+)\}/g, (_m, tag) => mailboxAddress(tag))
    .replace(/\{data:([^}|+]+)(?:\+(\d+))?(?:\|([^}]+))?\}/g, (_m, key, days, format) => {
      const value = runDataValue(key);
      if (value === undefined) throw new Error(`Nothing was stored as "${key}" earlier in this run (RUN_ID=${runId()})`);
      if (!days && !format) return value;
      const d = parseDate(value);
      d.setDate(d.getDate() + Number(days ?? 0));
      return formatDate(d, format);
    });
}
