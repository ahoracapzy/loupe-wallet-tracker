/**
 * Tiny CSV writer. Two safety rules:
 *  - Text that starts with = + - @ is prefixed with an apostrophe, so Excel never runs it as a formula
 *    (token names come from the blockchain and can be hostile).
 *  - A byte-order mark is added so Excel reads accented and non-Latin letters correctly.
 */
export type CsvCell = string | number | null | undefined;

export function csvCell(value: CsvCell): string {
  if (value === null || value === undefined) return "";
  let text: string;
  if (typeof value === "number") {
    text = Number.isFinite(value) ? String(value) : "";
  } else {
    text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  }
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: CsvCell[][]): string {
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}
