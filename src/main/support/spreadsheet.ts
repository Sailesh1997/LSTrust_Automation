import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';

/** A cell as Excel would hold it: whole numbers as numbers, MM-DD-YYYY or MM/DD/YYYY as dates, empty as blank. */
function cellValue(text: string): string | number | Date | null {
  if (text === '') return null;
  if (/^[1-9]\d{0,14}$/.test(text)) return Number(text);
  const date = text.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (date) return new Date(Date.UTC(Number(date[3]), Number(date[1]) - 1, Number(date[2])));
  return text;
}

/** Writes an .xlsx file with one sheet; the first row is the header. */
export async function writeSpreadsheet(file: string, rows: string[][], sheetName = 'Sheet1'): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);
  for (const row of rows) {
    sheet.addRow(row.map(cellValue)).eachCell((cell) => {
      if (cell.value instanceof Date) cell.numFmt = 'mm/dd/yyyy';
    });
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await workbook.xlsx.writeFile(file);
}

/** All sheet names and cell texts of an .xlsx file. */
export async function readSpreadsheetTexts(file: string): Promise<string[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(file);
  const texts: string[] = [];
  workbook.eachSheet((sheet) => {
    texts.push(sheet.name);
    sheet.eachRow((row) => row.eachCell((cell) => texts.push(cell.text)));
  });
  return texts;
}
