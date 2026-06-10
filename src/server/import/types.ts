export type CsvRow = {
  rowNumber: number;
  values: Record<string, string>;
};

export type ImportRowError = {
  rowNumber: number;
  reason: string;
};

export type ImportValidRow<T> = {
  rowNumber: number;
  data: T;
};

export type ImportPreview<T> = {
  totalRows: number;
  validRows: ImportValidRow<T>[];
  invalidRows: ImportRowError[];
};

export type ImportResult<T> = ImportPreview<T> & {
  importedRows: number;
  skippedDuplicates: number;
};
