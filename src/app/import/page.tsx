import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { AppNav } from "@/components/layout/app-nav";
import { ActionFeedback } from "@/components/shared/action-error";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  importContactsFromCsvText,
  importLeadsFromCsvText,
  previewContactsImport,
  previewLeadsImport,
} from "@/server/actions";

import { feedbackPath, getSearchParam, type SearchParams } from "../_lib/page-feedback";

export const dynamic = "force-dynamic";

const contactExample = `name,email,phone,socialHandle,tags,notes
Anna Martin,anna@example.com,+33123456789,@anna.photo,vip;creator,Interested in podcast setup`;

const leadExample = `name,email,phone,socialHandle,source,status,requestedService,notes,nextActionAt
Mila Studio,mila@example.com,+33111111111,@mila.studio,INSTAGRAM,NEW,Photo shoot,Asked about Saturday,2026-06-12`;

function summaryMessage(
  label: string,
  result: {
    totalRows: number;
    validRows: unknown[];
    invalidRows: unknown[];
    importedRows?: number;
    skippedDuplicates?: number;
  },
  previewOnly: boolean
) {
  const prefix = previewOnly ? `${label} preview` : `${label} import`;
  const importPart = previewOnly
    ? ""
    : ` Imported ${result.importedRows ?? 0}; skipped ${
        result.skippedDuplicates ?? 0
      } duplicates.`;

  return `${prefix}: ${result.validRows.length}/${result.totalRows} valid, ${result.invalidRows.length} invalid.${importPart}`;
}

async function previewContactsForm(formData: FormData) {
  "use server";

  const result = previewContactsImport(String(formData.get("inputText") ?? ""));
  redirect(
    feedbackPath("/import", {
      success: summaryMessage("Contacts", result, true),
    })
  );
}

async function importContactsForm(formData: FormData) {
  "use server";

  const result = await importContactsFromCsvText(
    String(formData.get("inputText") ?? "")
  );

  revalidatePath("/clients");
  revalidatePath("/settings");
  redirect(
    feedbackPath("/import", {
      success: summaryMessage("Contacts", result, false),
    })
  );
}

async function previewLeadsForm(formData: FormData) {
  "use server";

  const result = previewLeadsImport(String(formData.get("inputText") ?? ""));
  redirect(
    feedbackPath("/import", {
      success: summaryMessage("Leads", result, true),
    })
  );
}

async function importLeadsForm(formData: FormData) {
  "use server";

  const result = await importLeadsFromCsvText(String(formData.get("inputText") ?? ""));

  revalidatePath("/leads");
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  redirect(
    feedbackPath("/import", {
      success: summaryMessage("Leads", result, false),
    })
  );
}

export default async function ImportPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const params = searchParams ? await searchParams : {};
  const error = getSearchParam(params, "error");
  const success = getSearchParam(params, "success");

  return (
    <>
      <AppNav />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold">Import</h1>
          <p className="text-sm text-muted-foreground">
            Paste CSV-style rows to preview or import contacts and leads.
          </p>
        </div>
        <ActionFeedback error={error} success={success} />

        <div className="grid gap-4 lg:grid-cols-2">
          <ImportCard
            title="Contacts"
            label="Contact CSV"
            example={contactExample}
            previewAction={previewContactsForm}
            importAction={importContactsForm}
          />
          <ImportCard
            title="Leads"
            label="Lead CSV"
            example={leadExample}
            previewAction={previewLeadsForm}
            importAction={importLeadsForm}
          />
        </div>
      </main>
    </>
  );
}

function ImportCard({
  title,
  label,
  example,
  previewAction,
  importAction,
}: {
  title: string;
  label: string;
  example: string;
  previewAction: (formData: FormData) => Promise<void>;
  importAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={importAction} className="grid gap-3">
          <Label htmlFor={`${title}-input`}>{label}</Label>
          <Textarea
            id={`${title}-input`}
            name="inputText"
            rows={9}
            defaultValue={example}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="outline" formAction={previewAction}>
              Preview
            </Button>
            <Button type="submit">Import valid rows</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
