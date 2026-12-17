import fs from 'fs';
import path from 'path';
import type { FullResult, Reporter, TestCase, TestResult, TestStep } from '@playwright/test/reporter';

/** Tags naming the user a scenario runs as (see COMMANDS.md), shown in the User column. */
const USER_TAGS = ['@portalAdmin', '@principalAgent', '@groupAdmin', '@employee', '@visitor', '@prospect'];

/** Known bug = a scenario tagged @fail that failed as expected; it does not fail the run. */
type Status = 'Passed' | 'Failed' | 'Known bug' | 'Blocked';
type Row = { feature: string; scenario: string; users: string; status: Status; reason: string; seconds: number; evidence: string[]; tags: string[] };
/** One failed attempt of a test: the Given/When/Then step that failed and the full error. */
type Attempt = { attempt: number; step: string; error: string };

const stripColours = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, '');

/** The Gherkin step (Given/When/Then/And/But) in which the attempt failed, searched depth-first. */
function failedStep(steps: TestStep[]): string | undefined {
  for (const s of steps) {
    if (!s.error) continue;
    const inner = failedStep(s.steps);
    if (/^(Given|When|Then|And|But) /.test(s.title)) return s.title;
    if (inner) return inner;
  }
  return undefined;
}

/** The error without Playwright's stack trace and source excerpt, at most 25 lines. */
function errorText(result: TestResult): string {
  const e = result.errors[0];
  if (!e) return '';
  const lines = stripColours(e.message ?? e.value ?? '').split('\n');
  const end = lines.findIndex((l) => /^\s+at\s/.test(l));
  return (end > 0 ? lines.slice(0, end) : lines).filter((l) => l.trim()).slice(0, 25).join('\n');
}

export default class ExecutionSummaryReporter implements Reporter {
  private rows = new Map<string, Row>();
  private attempts = new Map<string, Attempt[]>();
  private outputFile: string;

  constructor(options: { outputFile?: string } = {}) {
    this.outputFile = options.outputFile ?? 'reports/execution-summary.md';
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const project = test.parent.project()?.name ?? '';
    if (project !== 'lstrust') return;
    const titles = test.titlePath().filter(Boolean);
    // titlePath: project > spec file > Feature > (Scenario Outline >) scenario
    const feature = titles[2] ?? '';
    const skipNote = [...test.annotations, ...result.annotations].find((a) => a.type === 'skip' || a.type === 'fixme')?.description;
    const firstError = stripColours(result.errors[0]?.message ?? '').split('\n').filter(Boolean).slice(0, 2).join(' ');
    if (result.status === 'failed' || result.status === 'timedOut') {
      const list = this.attempts.get(test.id) ?? [];
      list.push({ attempt: result.retry + 1, step: failedStep(result.steps) ?? '(before the first step)', error: errorText(result) });
      this.attempts.set(test.id, list);
    }
    const outcome = test.outcome();
    const markedFail = test.expectedStatus === 'failed';
    let status: Status;
    let reason = '';
    if (outcome === 'skipped') {
      status = 'Blocked';
      reason = skipNote ?? 'Skipped';
    } else if (outcome === 'expected' && markedFail) {
      status = 'Known bug';
      reason = firstError;
    } else if (outcome === 'expected' || outcome === 'flaky') {
      status = 'Passed';
      reason = outcome === 'flaky' ? 'Passed on retry' : '';
    } else if (markedFail) {
      status = 'Failed';
      reason = 'Tagged @fail (known bug) but it passed: the bug may be fixed, remove @fail.';
    } else {
      status = 'Failed';
      reason = firstError;
    }
    this.rows.set(test.id, {
      feature,
      scenario: test.title,
      users: test.tags.filter((tag) => USER_TAGS.includes(tag)).map((tag) => tag.slice(1)).join(', '),
      status,
      reason,
      seconds: Math.round(result.duration / 1000),
      evidence: result.attachments.filter((a) => a.contentType === 'image/png' && a.path).map((a) => path.relative(process.cwd(), a.path!)),
      tags: test.tags.filter((tag) => tag.startsWith('@tc-')),
    });
  }

  /**
   * For every Failed test: the step that failed and the full error of each attempt, folded so the page stays short.
   * GitHub shows this on the run's Summary page, so a developer can see what failed and why without a download.
   */
  private failureDetails(): string[] {
    const failed = [...this.rows.entries()].filter(([, r]) => r.status === 'Failed');
    if (!failed.length) return [];
    const out = ['## Failure details', ''];
    for (const [id, r] of failed) {
      const attempts = this.attempts.get(id) ?? [];
      const tc = r.tags.length ? ` (${r.tags.join(' ')})` : '';
      const as = r.users ? ` as ${r.users}` : '';
      out.push(`<details><summary><b>${escapeHtml(r.feature)} - ${escapeHtml(r.scenario)}</b>${escapeHtml(as + tc)}</summary>`, '');
      if (!attempts.length) out.push(r.reason, '');
      for (const a of attempts) {
        const of = attempts.length > 1 ? ` (attempt ${a.attempt} of ${attempts.length})` : '';
        out.push(`**Failed step${of}:** ${escapeHtml(a.step)}`, '', '```text', a.error.replace(/```/g, "'''"), '```', '');
      }
      out.push('</details>', '');
    }
    return out;
  }

  onEnd(result: FullResult): void {
    const rows = [...this.rows.values()];
    if (!rows.length) return;
    const count = (s: Status) => rows.filter((r) => r.status === s).length;
    const d = new Date();
    const p2 = (n: number) => String(n).padStart(2, '0');
    const finished = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
    const cell = (s: string) => s.replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
    const lines = [
      '# LS Trust automation - execution report',
      '',
      `Run id: ${process.env.LSTRUST_RUN_ID ?? '-'} | Environment: ${process.env.LSTRUST_BASE_URL ?? '-'} | Finished: ${finished} | Overall: ${count('Failed') ? 'failed' : result.status}`,
      '',
      '| Passed | Failed | Known bug | Blocked | Total |',
      '|---|---|---|---|---|',
      `| ${count('Passed')} | ${count('Failed')} | ${count('Known bug')} | ${count('Blocked')} | ${rows.length} |`,
      '',
      'Known bug: tagged @fail and failed as expected (does not fail the run). Blocked: skipped because an earlier scenario it needs did not complete, or tagged @fixme.',
      '',
      '| Feature | Scenario | User | Status | Time (s) | Reason / first error | Screenshots |',
      '|---|---|---|---|---|---|---|',
      ...rows.map((r) => `| ${cell(r.feature)} | ${cell(r.scenario)} | ${r.users || '-'} | ${r.status} | ${r.seconds} | ${cell(r.reason).slice(0, 300)} | ${r.evidence.length} |`),
      '',
      ...this.failureDetails(),
      'Business report with steps and screenshots: reports/cucumber-report/index.html (npm run report:bdd). Traces for failed tests: playwright-report/index.html (npm run report).',
    ];
    fs.mkdirSync(path.dirname(path.resolve(this.outputFile)), { recursive: true });
    fs.writeFileSync(path.resolve(this.outputFile), lines.join('\n'));
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
