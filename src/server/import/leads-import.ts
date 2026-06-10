import { LeadSource, LeadStatus } from "@prisma/client";
import { z } from "zod";

import { createLead } from "@/server/actions/leads";
import { createLeadSchema, type CreateLeadInput } from "@/server/validation";

import { parseCsvText } from "./csv";
import type { ImportPreview, ImportResult } from "./types";

const leadCsvRowSchema = z.object({
  name: z.string().trim().min(1, "name is required"),
  email: z.string().trim().optional().default(""),
  phone: z.string().trim().optional().default(""),
  socialHandle: z.string().trim().optional().default(""),
  source: z.string().trim().optional().default("WEBSITE"),
  status: z.string().trim().optional().default("NEW"),
  requestedService: z.string().trim().optional().default(""),
  notes: z.string().trim().optional().default(""),
  nextActionAt: z.string().trim().optional().default(""),
});

function optionalDate(value: string, fieldName: string) {
  if (!value) {
    return undefined;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`${fieldName} must be a valid date.`);
  }

  return date;
}

function toLeadInput(values: Record<string, string>): CreateLeadInput {
  const result = leadCsvRowSchema.safeParse(values);

  if (!result.success) {
    throw new Error(result.error.issues.map((issue) => issue.message).join("; "));
  }

  const parsed = result.data;

  return {
    name: parsed.name,
    email: parsed.email,
    phone: parsed.phone,
    socialHandle: parsed.socialHandle,
    source: parsed.source as LeadSource,
    status: parsed.status as LeadStatus,
    requestedService: parsed.requestedService,
    notes: parsed.notes,
    nextActionAt: optionalDate(parsed.nextActionAt, "nextActionAt"),
  };
}

export function previewLeadsImport(
  inputText: string
): ImportPreview<CreateLeadInput> {
  const rows = parseCsvText(inputText);
  const preview: ImportPreview<CreateLeadInput> = {
    totalRows: rows.length,
    validRows: [],
    invalidRows: [],
  };

  for (const row of rows) {
    try {
      const input = toLeadInput(row.values);
      const parsed = createLeadSchema.safeParse(input);

      if (!parsed.success) {
        preview.invalidRows.push({
          rowNumber: row.rowNumber,
          reason: parsed.error.issues.map((issue) => issue.message).join("; "),
        });
        continue;
      }

      preview.validRows.push({ rowNumber: row.rowNumber, data: input });
    } catch (error) {
      preview.invalidRows.push({
        rowNumber: row.rowNumber,
        reason: error instanceof Error ? error.message : "Invalid row.",
      });
    }
  }

  return preview;
}

export async function importLeadsFromCsvText(
  inputText: string
): Promise<ImportResult<CreateLeadInput>> {
  const preview = previewLeadsImport(inputText);
  let importedRows = 0;

  for (const row of preview.validRows) {
    const result = await createLead(row.data);

    if (result.ok) {
      importedRows += 1;
    } else {
      preview.invalidRows.push({
        rowNumber: row.rowNumber,
        reason: result.error,
      });
    }
  }

  return {
    ...preview,
    importedRows,
    skippedDuplicates: 0,
  };
}
