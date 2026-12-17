import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';

export interface MailMessage {
  subject: string;
  date: Date;
  to: string;
  links: string[];
  codes: string[];
  text: string;
  /** File names of the attachments. */
  attachments: string[];
}

/** Mailbox login from MAILBOX_USER and MAILBOX_APP_PASSWORD (a Gmail app password; spaces are ignored). */
export function mailboxLogin(): { user: string; secret: string } {
  const user = process.env.MAILBOX_USER;
  const secret = process.env.MAILBOX_APP_PASSWORD;
  if (!user || !secret) throw new Error('MAILBOX_USER and MAILBOX_APP_PASSWORD are not set.');
  return { user, secret: secret.replace(/\s/g, '') };
}

/** Spam is only searched when nothing matching is found in All Mail. */
const FOLDERS = ['[Gmail]/All Mail', '[Gmail]/Spam'];

/** Emails sent up to a minute before the step's start time still count (clock skew between DEV and the mailbox). */
const CLOCK_SKEW_MS = 60_000;

/** Only the newest emails to an address are looked at; each test address receives just a few. */
const SEARCH_WINDOW = 8;

/** Reads the links and 6-digit codes from a downloaded email. */
async function parse(source: Buffer): Promise<MailMessage> {
  const mail = await simpleParser(source);
  const html = typeof mail.html === 'string' ? mail.html : '';
  const raw = [html, mail.text ?? ''].join('\n');
  const plain = raw.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
  const to = Array.isArray(mail.to) ? mail.to.map((a) => a.text).join(', ') : (mail.to?.text ?? '');
  return {
    subject: mail.subject ?? '',
    date: mail.date ?? new Date(0),
    to,
    links: [...new Set((raw.match(/https?:\/\/[^\s"'<>]+/g) ?? []).map((l) => l.replace(/&amp;/g, '&')))],
    codes: plain.match(/(?<!\d)\d{6}(?!\d)/g) ?? [],
    text: plain.replace(/\s+/g, ' ').trim(),
    attachments: mail.attachments.map((a) => a.filename ?? ''),
  };
}

/**
 * One mailbox connection for the length of a wait: it logs in once, then each check reads only the subject and date
 * of new emails and downloads the full email only for those that match.
 */
class MailboxReader {
  private client?: ImapFlow;
  private readonly headers = new Map<string, { uid: number; subject: string; date: Date }>();
  private readonly messages = new Map<string, MailMessage>();

  private async connect(): Promise<ImapFlow> {
    if (this.client?.usable) return this.client;
    this.close();
    const { user, secret } = mailboxLogin();
    const client = new ImapFlow({
      host: process.env.MAILBOX_IMAP_HOST ?? 'imap.gmail.com',
      port: 993,
      secure: true,
      auth: { user, pass: secret },
      logger: false,
      connectionTimeout: 20_000,
      greetingTimeout: 15_000,
      socketTimeout: 60_000,
    });
    // Connection errors also fail the command in progress, which pollMailbox handles; this only stops them being unhandled.
    client.on('error', () => undefined);
    this.client = client;
    await client.connect();
    return client;
  }

  close(): void {
    this.client?.close();
    this.client = undefined;
  }

  /** Emails to `alias` received since `after` whose subject passes `wanted`, newest first (at most `limit`). */
  async find(alias: string, after: Date, wanted: (subject: string) => boolean, limit = SEARCH_WINDOW): Promise<MailMessage[]> {
    const client = await this.connect();
    const since = new Date(after.getTime() - 24 * 3600 * 1000);
    for (const folder of FOLDERS) {
      let lock;
      try {
        lock = await client.getMailboxLock(folder);
      } catch {
        continue;
      }
      try {
        const key = (uid: number) => `${folder}:${uid}`;
        const found = await client.search({ since, to: alias }, { uid: true });
        const uids = (found || []).slice(-SEARCH_WINDOW);

        const unknown = uids.filter((uid) => !this.headers.has(key(uid)));
        if (unknown.length) {
          for await (const msg of client.fetch(unknown, { uid: true, envelope: true }, { uid: true })) {
            this.headers.set(key(msg.uid), { uid: msg.uid, subject: msg.envelope?.subject ?? '', date: new Date(msg.envelope?.date ?? 0) });
          }
        }

        const matches = uids
          .map((uid) => this.headers.get(key(uid)))
          .filter((h): h is { uid: number; subject: string; date: Date } => !!h && h.date.getTime() >= after.getTime() - CLOCK_SKEW_MS && wanted(h.subject))
          .sort((a, b) => b.date.getTime() - a.date.getTime())
          .slice(0, limit);
        if (!matches.length) continue;

        for (const h of matches.filter((m) => !this.messages.has(key(m.uid)))) {
          const msg = await client.fetchOne(String(h.uid), { source: true }, { uid: true });
          if (msg && msg.source) this.messages.set(key(h.uid), await parse(msg.source));
        }
        const result = matches.map((h) => this.messages.get(key(h.uid))).filter((m): m is MailMessage => !!m);
        if (result.length) return result;
      } finally {
        lock.release();
      }
    }
    return [];
  }
}

/** Time between mailbox checks: emails usually arrive within a few seconds. */
const POLL_MS = 5_000;

/** One mailbox check normally takes a second or two; a check that takes longer has stalled and is dropped. */
const CHECK_LIMIT_MS = 30_000;

/** Runs one mailbox check, or fails it after CHECK_LIMIT_MS so a stalled connection cannot hang the test. */
async function withinCheckLimit<T>(mailbox: MailboxReader, check: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      mailbox.close();
      reject(new Error(`The mailbox did not answer within ${CHECK_LIMIT_MS / 1000}s.`));
    }, CHECK_LIMIT_MS);
  });
  try {
    return await Promise.race([check, limit]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Checks the mailbox every POLL_MS until `check` returns a value or `timeoutMs` passes. A failed or stalled check
 * drops the connection and the next check opens a new one; a wrong app password is reported straight away.
 */
async function pollMailbox<T>(timeoutMs: number, timeoutMessage: string, check: (mailbox: MailboxReader) => Promise<T | undefined>): Promise<T> {
  const mailbox = new MailboxReader();
  const end = Date.now() + timeoutMs;
  let lastError = '';
  try {
    while (true) {
      try {
        const result = await withinCheckLimit(mailbox, check(mailbox));
        if (result !== undefined) return result;
      } catch (e: any) {
        mailbox.close();
        if (e?.authenticationFailed) throw new Error('The mailbox refused the login: check MAILBOX_USER and MAILBOX_APP_PASSWORD.');
        lastError = ` Last mailbox error: ${e?.message ?? e}`;
      }
      if (Date.now() > end) throw new Error(timeoutMessage + lastError);
      await new Promise((r) => setTimeout(r, POLL_MS));
    }
  } finally {
    mailbox.close();
  }
}

/** Reads the mailbox once, with the same time limit as a single check. */
async function readOnce<T>(read: (mailbox: MailboxReader) => Promise<T>): Promise<T> {
  const mailbox = new MailboxReader();
  try {
    return await withinCheckLimit(mailbox, read(mailbox));
  } finally {
    mailbox.close();
  }
}

/** Emails to `alias` received since `after`, newest first. */
export async function findMessages(alias: string, after: Date): Promise<MailMessage[]> {
  return readOnce((mailbox) => mailbox.find(alias, after, () => true));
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
  return readOnce(async (mailbox) => (await mailbox.find(alias, after, isCodeEmail)).flatMap((m) => m.codes));
}

/** Waits for a verification-code email to `alias` sent since `after` and returns its code, skipping codes in `exclude`. */
export async function waitForOneTimeCode(alias: string, after: Date, exclude: string[] = [], timeoutMs = 120_000): Promise<string> {
  const old = new Set(exclude);
  return pollMailbox(timeoutMs, `No new one-time code reached ${alias} within ${timeoutMs / 1000}s.`, async (mailbox) =>
    (await mailbox.find(alias, after, isCodeEmail)).flatMap((m) => m.codes).find((c) => !old.has(c)),
  );
}
