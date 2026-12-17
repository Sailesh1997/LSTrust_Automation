import tls from 'tls';
import { execFileSync } from 'child_process';

export interface MailMessage {
  subject: string;
  date: Date;
  to: string;
  links: string[];
  codes: string[];
  text: string;
}

/** Mailbox login: MAILBOX_USER / MAILBOX_APP_PASSWORD, or on Windows the Credential Manager entry LSQA_MAILBOX. */
export function mailboxLogin(): { user: string; secret: string } {
  if (process.env.MAILBOX_USER && process.env.MAILBOX_APP_PASSWORD) {
    return { user: process.env.MAILBOX_USER, secret: process.env.MAILBOX_APP_PASSWORD.replace(/\s/g, '') };
  }
  if (process.platform !== 'win32') throw new Error('MAILBOX_USER and MAILBOX_APP_PASSWORD are not set.');
  const target = process.env.MAILBOX_CREDENTIAL_TARGET ?? 'LSQA_MAILBOX';
  const script = `
$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @"
using System; using System.Runtime.InteropServices;
public class LsCred {
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] public struct C { public uint F; public uint T; public string N; public string Cm; public System.Runtime.InteropServices.ComTypes.FILETIME W; public uint S; public IntPtr B; public uint P; public uint AC; public IntPtr A; public string AL; public string U; }
  [DllImport("advapi32.dll", CharSet=CharSet.Unicode, SetLastError=true)] public static extern bool CredReadW(string t, uint ty, uint f, out IntPtr c);
  [DllImport("advapi32.dll")] public static extern void CredFree(IntPtr c);
  public static string[] Read(string t) { IntPtr p; if (!CredReadW(t, 1, 0, out p)) return null; C c = (C)Marshal.PtrToStructure(p, typeof(C)); byte[] b = new byte[c.S]; Marshal.Copy(c.B, b, 0, (int)c.S); string u = c.U; CredFree(p); return new string[]{u, Convert.ToBase64String(b)}; }
}
"@
$r=[LsCred]::Read('${target.replace(/'/g, "''")}')
if ($r -eq $null) { exit 3 }
[Console]::Out.Write((@{u=$r[0]; s=$r[1]} | ConvertTo-Json -Compress))`;
  let out: string;
  try {
    out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    throw new Error(`MAILBOX_USER and MAILBOX_APP_PASSWORD are not set, and there is no "${target}" entry in Windows Credential Manager.`);
  }
  const parsed = JSON.parse(out);
  const blob = Buffer.from(String(parsed.s), 'base64');
  const secret = blob.length % 2 === 0 ? blob.toString('utf16le') : blob.toString('utf-8');
  return { user: parsed.u, secret: secret.replace(/\s/g, '') };
}

class ImapSession {
  private socket!: tls.TLSSocket;
  private buffer = Buffer.alloc(0);
  private tag = 0;
  private waiter?: () => void;
  private closed = false;

  async open(host: string): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.socket = tls.connect({ host, port: 993, servername: host }, () => resolve());
      this.socket.on('error', reject);
      this.socket.on('data', (d: Buffer) => {
        this.buffer = Buffer.concat([this.buffer, d]);
        this.waiter?.();
      });
      this.socket.on('close', () => {
        this.closed = true;
        this.waiter?.();
      });
    });
    await this.until((s) => /\r\n/.test(s));
    this.buffer = Buffer.alloc(0);
  }

  private async until(done: (s: string) => boolean, timeoutMs = 30000): Promise<string> {
    const start = Date.now();
    while (!done(this.buffer.toString('latin1'))) {
      if (this.closed) throw new Error('IMAP connection closed');
      if (Date.now() - start > timeoutMs) throw new Error('IMAP response timed out');
      await new Promise<void>((r) => {
        this.waiter = r;
        setTimeout(r, 500);
      });
    }
    return this.buffer.toString('latin1');
  }

  async command(cmd: string): Promise<string> {
    const t = `A${++this.tag}`;
    this.buffer = Buffer.alloc(0);
    this.socket.write(`${t} ${cmd}\r\n`);
    const complete = (s: string) => {
      let pos = 0;
      while (true) {
        const eol = s.indexOf('\r\n', pos);
        if (eol < 0) return false;
        const line = s.slice(pos, eol);
        const lit = line.match(/\{(\d+)\}$/);
        if (lit) {
          pos = eol + 2 + Number(lit[1]);
          if (pos > s.length) return false;
          continue;
        }
        if (line.startsWith(`${t} `)) return true;
        pos = eol + 2;
      }
    };
    const raw = await this.until(complete, 60000);
    const last = raw.trimEnd().split('\r\n').pop() ?? '';
    if (!last.startsWith(`${t} OK`)) throw new Error(`IMAP command failed: ${cmd.split(' ')[0]} -> ${last.replace(/^A\d+ /, '').slice(0, 80)}`);
    return raw;
  }

  close(): void {
    try {
      this.socket.write(`A${++this.tag} LOGOUT\r\n`);
    } catch {
      /* ignore */
    }
    this.socket.end();
  }
}

const quote = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

function decodeWords(s: string): string {
  return s.replace(/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi, (_m, _cs, enc, txt) =>
    enc.toUpperCase() === 'B'
      ? Buffer.from(txt, 'base64').toString('utf-8')
      : Buffer.from(txt.replace(/_/g, ' ').replace(/=([0-9A-F]{2})/gi, (_x: string, h: string) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString('utf-8'),
  );
}

function splitHeaders(raw: string): { headers: Record<string, string>; body: string } {
  const i = raw.search(/\r?\n\r?\n/);
  const head = i >= 0 ? raw.slice(0, i) : raw;
  const body = i >= 0 ? raw.slice(i).replace(/^\r?\n\r?\n/, '') : '';
  const headers: Record<string, string> = {};
  for (const line of head.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/)) {
    const m = line.match(/^([^:]+):\s*(.*)$/);
    if (m) headers[m[1].toLowerCase()] = m[2];
  }
  return { headers, body };
}

function decodeBody(body: string, encoding = ''): string {
  const e = encoding.toLowerCase();
  if (e.includes('base64')) return Buffer.from(body.replace(/\s/g, ''), 'base64').toString('utf-8');
  if (e.includes('quoted-printable')) {
    const bytes = body.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, (_m, h) => String.fromCharCode(parseInt(h, 16)));
    return Buffer.from(bytes, 'latin1').toString('utf-8');
  }
  return Buffer.from(body, 'latin1').toString('utf-8');
}

function textParts(raw: string): string[] {
  const { headers, body } = splitHeaders(raw);
  const type = headers['content-type'] ?? 'text/plain';
  const boundary = type.match(/boundary="?([^";]+)"?/i)?.[1];
  if (/multipart\//i.test(type) && boundary) {
    return body
      .split(`--${boundary}`)
      .slice(1)
      .filter((p) => !p.startsWith('--'))
      .flatMap((p) => textParts(p.replace(/^\r?\n/, '')));
  }
  if (/text\/(html|plain)/i.test(type)) return [decodeBody(body, headers['content-transfer-encoding'])];
  return [];
}

function parse(raw: string): MailMessage {
  const { headers } = splitHeaders(raw);
  const text = textParts(raw).join('\n');
  const plain = text.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
  const links = [...new Set((text.match(/https?:\/\/[^\s"'<>]+/g) ?? []).map((l) => l.replace(/&amp;/g, '&')))];
  return {
    subject: decodeWords(headers['subject'] ?? ''),
    date: new Date(headers['date'] ?? 0),
    to: headers['to'] ?? '',
    links,
    codes: plain.match(/(?<!\d)\d{6}(?!\d)/g) ?? [],
    text: plain.replace(/\s+/g, ' ').trim(),
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Spam is only searched when nothing matching is found in All Mail. */
const FOLDERS = ['[Gmail]/All Mail', '[Gmail]/Spam'];

/** Emails sent up to a minute before the step's start time still count (clock skew between DEV and the mailbox). */
const CLOCK_SKEW_MS = 60_000;

/** Only the newest emails to an address are looked at; each test address receives just a few. */
const SEARCH_WINDOW = 8;

interface MailHeader {
  uid: string;
  subject: string;
  date: Date;
}

/** Splits a FETCH response into one entry per message: its UID and the literal (headers or full message) it carries. */
function fetchedLiterals(raw: string): { uid: string; literal: string }[] {
  const out: { uid: string; literal: string }[] = [];
  const re = /^\* \d+ FETCH \(([^\r\n]*)\{(\d+)\}\r\n/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) {
    const start = m.index + m[0].length;
    const literal = raw.slice(start, start + Number(m[2]));
    const uid = (m[1] + raw.slice(start + literal.length, raw.indexOf('\r\n', start + literal.length))).match(/UID (\d+)/)?.[1];
    if (uid) out.push({ uid, literal });
    re.lastIndex = start + literal.length;
  }
  return out;
}

/**
 * One mailbox connection for the length of a wait: it logs in once, then each check reads only the subject and date
 * of new emails and downloads the full email only for those that match.
 */
class MailboxReader {
  private imap?: ImapSession;
  private readonly headers = new Map<string, MailHeader>();
  private readonly messages = new Map<string, MailMessage>();

  private async session(): Promise<ImapSession> {
    if (this.imap) return this.imap;
    const { user, secret } = mailboxLogin();
    const imap = new ImapSession();
    await imap.open(process.env.MAILBOX_IMAP_HOST ?? 'imap.gmail.com');
    try {
      await imap.command(`LOGIN ${quote(user)} ${quote(secret)}`);
    } catch (e) {
      imap.close();
      throw e;
    }
    return (this.imap = imap);
  }

  close(): void {
    this.imap?.close();
    this.imap = undefined;
  }

  /** Emails to `alias` received since `after` whose subject passes `wanted`, newest first (at most `limit`). */
  async find(alias: string, after: Date, wanted: (subject: string) => boolean, limit = SEARCH_WINDOW): Promise<MailMessage[]> {
    const imap = await this.session();
    const since = new Date(after.getTime() - 24 * 3600 * 1000);
    const sinceText = `${since.getDate()}-${MONTHS[since.getMonth()]}-${since.getFullYear()}`;
    for (const folder of FOLDERS) {
      try {
        // Selecting the folder again on every check makes newly arrived emails visible to SEARCH.
        await imap.command(`EXAMINE ${quote(folder)}`);
      } catch {
        continue;
      }
      const search = await imap.command(`UID SEARCH SINCE ${sinceText} TO ${quote(alias)}`);
      const uids = (search.match(/\* SEARCH([\d ]*)/)?.[1] ?? '').trim().split(/\s+/).filter(Boolean).slice(-SEARCH_WINDOW);
      const key = (uid: string) => `${folder}:${uid}`;

      const unknown = uids.filter((uid) => !this.headers.has(key(uid)));
      if (unknown.length) {
        const raw = await imap.command(`UID FETCH ${unknown.join(',')} (UID BODY.PEEK[HEADER.FIELDS (SUBJECT DATE)])`);
        for (const { uid, literal } of fetchedLiterals(raw)) {
          const { headers } = splitHeaders(literal);
          this.headers.set(key(uid), { uid, subject: decodeWords(headers['subject'] ?? ''), date: new Date(headers['date'] ?? 0) });
        }
      }

      const matches = uids
        .map((uid) => this.headers.get(key(uid)))
        .filter((h): h is MailHeader => !!h && h.date.getTime() >= after.getTime() - CLOCK_SKEW_MS && wanted(h.subject))
        .sort((a, b) => b.date.getTime() - a.date.getTime())
        .slice(0, limit);
      if (!matches.length) continue;

      const missing = matches.filter((h) => !this.messages.has(key(h.uid)));
      if (missing.length) {
        const raw = await imap.command(`UID FETCH ${missing.map((h) => h.uid).join(',')} (UID BODY.PEEK[])`);
        for (const { uid, literal } of fetchedLiterals(raw)) this.messages.set(key(uid), parse(literal));
      }
      const found = matches.map((h) => this.messages.get(key(h.uid))).filter((m): m is MailMessage => !!m);
      if (found.length) return found;
    }
    return [];
  }
}

/** Time between mailbox checks: emails usually arrive within a few seconds. */
const POLL_MS = 5_000;

/**
 * Checks the mailbox every POLL_MS until `check` returns a value or `timeoutMs` passes. A dropped connection is
 * reopened once; a second failure in a row (e.g. a wrong app password) is reported straight away.
 */
async function pollMailbox<T>(timeoutMs: number, timeoutMessage: string, check: (mailbox: MailboxReader) => Promise<T | undefined>): Promise<T> {
  const mailbox = new MailboxReader();
  const end = Date.now() + timeoutMs;
  let failedBefore = false;
  try {
    while (true) {
      try {
        const result = await check(mailbox);
        if (result !== undefined) return result;
        failedBefore = false;
      } catch (e) {
        mailbox.close();
        if (failedBefore) throw e;
        failedBefore = true;
      }
      if (Date.now() > end) throw new Error(timeoutMessage);
      await new Promise((r) => setTimeout(r, POLL_MS));
    }
  } finally {
    mailbox.close();
  }
}

/** Emails to `alias` received since `after`, newest first. */
export async function findMessages(alias: string, after: Date): Promise<MailMessage[]> {
  const mailbox = new MailboxReader();
  try {
    return await mailbox.find(alias, after, () => true);
  } finally {
    mailbox.close();
  }
}

/** Emails normally arrive within 30 seconds; two minutes leaves room for a slow DEV mail queue. */
export async function waitForMessage(alias: string, subject: string, after: Date, timeoutMs = 120_000): Promise<MailMessage> {
  const wanted = (s: string) => s.toLowerCase().includes(subject.toLowerCase());
  return pollMailbox(timeoutMs, `No email "${subject}" reached ${alias} within ${timeoutMs / 1000}s.`, async (mailbox) => (await mailbox.find(alias, after, wanted, 1))[0]);
}

/** Verification codes come in an email whose subject mentions a code ("One Time Authentication Code"). */
const isCodeEmail = (subject: string) => /\bcode\b/i.test(subject);

/**
 * Codes already sent to `alias` (newest first). Read them before asking the portal for a new code, and pass them to
 * waitForOneTimeCode: a scenario that ran just before (for example the wrong-code check) may have sent a code that the
 * new request replaces, and that older email still falls inside the clock-skew window.
 */
export async function existingCodes(alias: string, after: Date): Promise<string[]> {
  const mailbox = new MailboxReader();
  try {
    return (await mailbox.find(alias, after, isCodeEmail)).flatMap((m) => m.codes);
  } finally {
    mailbox.close();
  }
}

/** Waits for a verification-code email to `alias` sent since `after` and returns its code, skipping codes in `exclude`. */
export async function waitForOneTimeCode(alias: string, after: Date, exclude: string[] = [], timeoutMs = 120_000): Promise<string> {
  const old = new Set(exclude);
  return pollMailbox(timeoutMs, `No new one-time code reached ${alias} within ${timeoutMs / 1000}s.`, async (mailbox) =>
    (await mailbox.find(alias, after, isCodeEmail)).flatMap((m) => m.codes).find((c) => !old.has(c)),
  );
}
