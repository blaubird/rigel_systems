import { z } from "zod";

import { db } from "@/lib/db";
import { createContactSchema, type CreateContactInput } from "@/server/validation";

import { getDemoTenantId } from "../queries/tenant";
import { parseCsvText } from "./csv";
import type { ImportPreview, ImportResult } from "./types";

const contactCsvRowSchema = z.object({
  name: z.string().trim().min(1, "name is required"),
  email: z.string().trim().optional().default(""),
  phone: z.string().trim().optional().default(""),
  socialHandle: z.string().trim().optional().default(""),
  tags: z.string().trim().optional().default(""),
  notes: z.string().trim().optional().default(""),
});

function toContactInput(values: Record<string, string>): CreateContactInput {
  const result = contactCsvRowSchema.safeParse(values);

  if (!result.success) {
    throw new Error(result.error.issues.map((issue) => issue.message).join("; "));
  }

  const parsed = result.data;

  return {
    name: parsed.name,
    email: parsed.email,
    phone: parsed.phone,
    socialHandle: parsed.socialHandle,
    tags: parsed.tags
      .split(";")
      .map((tag) => tag.trim())
      .filter(Boolean),
    notes: parsed.notes,
  };
}

export function previewContactsImport(
  inputText: string
): ImportPreview<CreateContactInput> {
  const rows = parseCsvText(inputText);
  const preview: ImportPreview<CreateContactInput> = {
    totalRows: rows.length,
    validRows: [],
    invalidRows: [],
  };

  for (const row of rows) {
    try {
      const input = toContactInput(row.values);
      const parsed = createContactSchema.safeParse(input);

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

export async function importContactsFromCsvText(
  inputText: string
): Promise<ImportResult<CreateContactInput>> {
  const preview = previewContactsImport(inputText);
  const tenantId = await getDemoTenantId();
  let importedRows = 0;
  let skippedDuplicates = 0;

  for (const row of preview.validRows) {
    const duplicateFilters = [
      row.data.email ? { email: row.data.email } : null,
      row.data.phone ? { phone: row.data.phone } : null,
    ].filter(Boolean);

    const duplicate =
      duplicateFilters.length > 0
        ? await db.contact.findFirst({
            where: {
              tenantId,
              OR: duplicateFilters as [{ email: string } | { phone: string }],
            },
          })
        : null;

    if (duplicate) {
      skippedDuplicates += 1;
      continue;
    }

    await db.contact.create({
      data: {
        tenantId,
        ...row.data,
      },
    });
    importedRows += 1;
  }

  return {
    ...preview,
    importedRows,
    skippedDuplicates,
  };
}
