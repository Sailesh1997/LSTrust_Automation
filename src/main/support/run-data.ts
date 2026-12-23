import fs from 'fs';
import path from 'path';

/**
 * Values saved by the steps for the whole run, so a later scenario or feature can use them.
 * Kept in reports/run-data/<RUN_ID>.json. Set RUN_ID to continue an earlier run.
 */

export function runId(): string {
  return process.env.RUN_ID || 'local';
}

function dataFile(): string {
  return path.resolve(process.cwd(), 'reports/run-data', `${runId()}.json`);
}

export function readRunData(): Record<string, string> {
  const file = dataFile();
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf-8')) : {};
}

export function saveRunData(key: string, value: string): void {
  const file = dataFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ ...readRunData(), [key]: value }, null, 1));
}

export function runDataValue(key: string): string | undefined {
  return readRunData()[key];
}
