/*
 * Builds the member census Excel file (.xlsx) that the census scenarios upload, from the test data.
 *
 * An .xlsx file is a zip of a few small XML files. This writes them directly: one sheet named "Data File Template"
 * with the portal template's 17 columns, dates as real Excel dates (mm/dd/yyyy), digit-only ZIP codes as numbers
 * and empty values as empty cells. Writing the cells directly keeps full control over what the portal validates,
 * and needs no Excel library for a file that always has the same simple shape.
 * If the template ever needs more (several sheets, formulas, styling), switch to a library such as exceljs.
 * Needs Node.js 22.2 or later (zlib.crc32).
 */
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { dataSetName } from './test-data';

export interface CensusMember {
  firstName: string;
  middleName?: string;
  lastName: string;
  birthDate?: string;
  email?: string;
  hireDate?: string;
  sex?: string;
  maritalStatus?: string;
  mobilePhone?: string;
  address1?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

const HEADERS = ['First Name', 'Middle Name', 'Last Name', 'Birthdate', 'Email Address', 'Hire Date', 'Sex', 'Marital Status',
  'Mobile Phone', 'Alternate Phone', 'Employee ID', 'Employee SSN', 'Address 1', 'Address 2', 'City', 'State', 'Zip Code'];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const col = (i: number) => String.fromCharCode(65 + i);

function serial(mdy: string): number {
  const [m, d, y] = mdy.split(/[-/]/).map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000);
}

function sheetXml(members: CensusMember[]): string {
  const cell = (ref: string, v: string | number | undefined, date = false) => {
    if (v === undefined || v === '') return '';
    if (date) return `<c r="${ref}" s="1"><v>${serial(String(v))}</v></c>`;
    if (typeof v === 'number') return `<c r="${ref}"><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`;
  };
  const rows = [`<row r="1">${HEADERS.map((h, i) => cell(`${col(i)}1`, h)).join('')}</row>`];
  members.forEach((m, n) => {
    const r = n + 2;
    const values: [string | number | undefined, boolean][] = [
      [m.firstName, false], [m.middleName, false], [m.lastName, false], [m.birthDate, true], [m.email, false], [m.hireDate, true],
      [m.sex, false], [m.maritalStatus, false], [m.mobilePhone, false], [undefined, false], [undefined, false], [undefined, false],
      [m.address1, false], [undefined, false], [m.city, false], [m.state, false], [m.zipCode && /^\d+$/.test(m.zipCode) ? Number(m.zipCode) : m.zipCode, false],
    ];
    rows.push(`<row r="${r}">${values.map(([v, d], i) => cell(`${col(i)}${r}`, v, d)).join('')}</row>`);
  });
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.join('')}</sheetData></worksheet>`;
}

const PARTS = (sheet: string): Record<string, string> => ({
  '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
  '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Data File Template" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
  'xl/styles.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="mm/dd/yyyy"/></numFmts><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`,
  'xl/worksheets/sheet1.xml': sheet,
});

function zip(files: Record<string, string>): Buffer {
  const local: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content, 'utf-8');
    const nameBuf = Buffer.from(name, 'utf-8');
    const crc = zlib.crc32(data);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0, 6); head.writeUInt16LE(0, 8);
    head.writeUInt16LE(0, 10); head.writeUInt16LE(0x21, 12); head.writeUInt32LE(crc, 14); head.writeUInt32LE(data.length, 18);
    head.writeUInt32LE(data.length, 22); head.writeUInt16LE(nameBuf.length, 26); head.writeUInt16LE(0, 28);
    local.push(head, nameBuf, data);
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt16LE(20, 4); dir.writeUInt16LE(20, 6); dir.writeUInt16LE(0, 8); dir.writeUInt16LE(0, 10);
    dir.writeUInt16LE(0, 12); dir.writeUInt16LE(0x21, 14); dir.writeUInt32LE(crc, 16); dir.writeUInt32LE(data.length, 20);
    dir.writeUInt32LE(data.length, 24); dir.writeUInt16LE(nameBuf.length, 28); dir.writeUInt32LE(offset, 42);
    central.push(dir, nameBuf);
    offset += head.length + nameBuf.length + data.length;
  }
  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(centralBuf.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, centralBuf, end]);
}

export function writeCensusFile(fileName: string, members: CensusMember[]): string {
  // One folder per test-data set, so features running in parallel never overwrite each other's file.
  const dir = path.resolve(process.cwd(), 'src/test/resources/generated', dataSetName());
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, fileName);
  fs.writeFileSync(file, zip(PARTS(sheetXml(members))));
  return file;
}
