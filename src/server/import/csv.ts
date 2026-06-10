import type { CsvRow } from "./types";

function parseLine(line: string) {
  const cells: string[] = [];
  let current = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (char === '"' && quoted && next === '"') {
      current += '"';
      index += 1;
      continue;
    }

    if (char === '"') {
      quoted = !quoted;
      continue;
    }

    if (char === "," && !quoted) {
      cells.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  cells.push(current.trim());
  return cells;
}

export function parseCsvText(inputText: string): CsvRow[] {
  const lines = inputText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return [];
  }

  const headers = parseLine(lines[0]).map((header) => header.trim());

  return lines.slice(1).map((line, index) => {
    const cells = parseLine(line);
    const values = Object.fromEntries(
      headers.map((header, headerIndex) => [header, cells[headerIndex] ?? ""])
    );

    return {
      rowNumber: index + 2,
      values,
    };
  });
}
