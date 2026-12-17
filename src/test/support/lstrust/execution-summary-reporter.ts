import fs from 'fs';
import path from 'path';
import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';

/** Known bug = a scenario tagged @fail that failed as expected; it does not fail the run. */
type Status = 'Passed' | 'Failed' | 'Known bug' | 'Blocked';
type Row = { feature: string; scenario: string; status: Status; reason: string; seconds: number; evidence: string[] };

export default class ExecutionSummaryReporter implements Reporter {
  private rows = new Map<string, Row>();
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
    const firstError = (result.errors[0]?.message ?? '').replace(/\u001b\[[0-9;]*m/g, '').split('\n').filter(Boolean).slice(0, 2).join(' ');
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
      status,
      reason,
      seconds: Math.round(result.duration / 1000),
      evidence: result.attachments.filter((a) => a.contentType === 'image/png' && a.path).map((a) => path.relative(process.cwd(), a.path!)),
    });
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
      '| Feature | Scenario | Status | Time (s) | Reason / first error | Screenshots |',
      '|---|---|---|---|---|---|',
      ...rows.map((r) => `| ${cell(r.feature)} | ${cell(r.scenario)} | ${r.status} | ${r.seconds} | ${cell(r.reason).slice(0, 300)} | ${r.evidence.length} |`),
      '',
      'Business report with steps and screenshots: reports/cucumber-report/index.html (npm run report:bdd). Traces for failed tests: playwright-report/index.html (npm run report).',
    ];
    fs.mkdirSync(path.dirname(path.resolve(this.outputFile)), { recursive: true });
    fs.writeFileSync(path.resolve(this.outputFile), lines.join('\n'));
  }
}
