import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';

/** Writes an .xlsx file with one sheet; the first row is the header. */
export async function writeSpreadsheet(file: string, rows: string[][], sheetName = 'Sheet1'): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.addWorksheet(sheetName).addRows(rows);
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
