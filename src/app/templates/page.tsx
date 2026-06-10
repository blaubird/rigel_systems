import { TemplateType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { AppNav } from "@/components/layout/app-nav";
import { ActionFeedback } from "@/components/shared/action-error";
import { CopyButton } from "@/components/shared/copy-button";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createMessageTemplate,
  toggleMessageTemplateActive,
  updateMessageTemplate,
} from "@/server/actions";
import { listAllMessageTemplates } from "@/server/queries";

import { feedbackPath, getSearchParam, type SearchParams } from "../_lib/page-feedback";

export const dynamic = "force-dynamic";

function checkboxValue(formData: FormData) {
  return formData.get("isActive") === "on";
}

function redirectTemplates(result: { ok: boolean; error?: string }, success: string) {
  revalidatePath("/templates");
  redirect(
    feedbackPath(
      "/templates",
      result.ok ? { success } : { error: result.error ?? "Template update failed." }
    )
  );
}

async function createTemplateForm(formData: FormData) {
  "use server";

  const result = await createMessageTemplate({
    name: String(formData.get("name") ?? ""),
    type: String(formData.get("type") ?? TemplateType.OTHER) as never,
    body: String(formData.get("body") ?? ""),
    isActive: checkboxValue(formData),
  });

  redirectTemplates(result, "Template created.");
}

async function updateTemplateForm(formData: FormData) {
  "use server";

  const result = await updateMessageTemplate(String(formData.get("id") ?? ""), {
    name: String(formData.get("name") ?? ""),
    type: String(formData.get("type") ?? TemplateType.OTHER) as never,
    body: String(formData.get("body") ?? ""),
    isActive: checkboxValue(formData),
  });

  redirectTemplates(result, "Template updated.");
}

async function toggleTemplateForm(formData: FormData) {
  "use server";

  const result = await toggleMessageTemplateActive(
    String(formData.get("id") ?? ""),
    String(formData.get("nextActive") ?? "") === "true"
  );

  redirectTemplates(result, "Template status changed.");
}

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const params = searchParams ? await searchParams : {};
  const templates = await listAllMessageTemplates();
  const grouped = Map.groupBy(templates, (template) => template.type);
  const error = getSearchParam(params, "error");
  const success = getSearchParam(params, "success");

  return (
    <>
      <AppNav />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold">Templates</h1>
          <p className="text-sm text-muted-foreground">
            Manage local copy-ready message templates. No messaging integration yet.
          </p>
        </div>
        <ActionFeedback error={error} success={success} />

        <Card>
          <CardHeader>
            <CardTitle>Create template</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createTemplateForm} className="grid gap-4 md:grid-cols-3">
              <TextInput name="name" label="Name" required />
              <SelectInput name="type" label="Type" options={Object.values(TemplateType)} />
              <label className="flex items-end gap-2 text-sm">
                <input type="checkbox" name="isActive" defaultChecked />
                Active
              </label>
              <div className="md:col-span-3">
                <Label htmlFor="body">Body</Label>
                <Textarea id="body" name="body" rows={4} required />
              </div>
              <div className="md:col-span-3">
                <Button type="submit">Create template</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {[...grouped.entries()].map(([type, items]) => (
          <section key={type} className="flex flex-col gap-3">
            <h2 className="text-lg font-medium">{type.replaceAll("_", " ")}</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              {items.map((template) => (
                <Card key={template.id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-4">
                    <div className="min-w-0">
                      <CardTitle>{template.name}</CardTitle>
                      <StatusBadge value={template.isActive ? "Active" : "Inactive"} />
                    </div>
                    <CopyButton text={template.body} />
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <form action={updateTemplateForm} className="grid gap-3">
                      <input type="hidden" name="id" value={template.id} />
                      <div className="grid gap-3 md:grid-cols-2">
                        <TextInput name="name" label="Name" defaultValue={template.name} required />
                        <SelectInput
                          name="type"
                          label="Type"
                          options={Object.values(TemplateType)}
                          defaultValue={template.type}
                        />
                      </div>
                      <div>
                        <Label htmlFor={`body-${template.id}`}>Body</Label>
                        <Textarea
                          id={`body-${template.id}`}
                          name="body"
                          rows={5}
                          defaultValue={template.body}
                          required
                        />
                      </div>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          name="isActive"
                          defaultChecked={template.isActive}
                        />
                        Active
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <Button type="submit" size="sm">Update</Button>
                      </div>
                    </form>
                    <form action={toggleTemplateForm}>
                      <input type="hidden" name="id" value={template.id} />
                      <input
                        type="hidden"
                        name="nextActive"
                        value={String(!template.isActive)}
                      />
                      <Button type="submit" size="sm" variant="outline">
                        {template.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        ))}
      </main>
    </>
  );
}

function TextInput({
  name,
  label,
  defaultValue = "",
  required,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} defaultValue={defaultValue} required={required} />
    </div>
  );
}

function SelectInput({
  name,
  label,
  options,
  defaultValue,
}: {
  name: string;
  label: string;
  options: string[];
  defaultValue?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        className="h-10 rounded-md border border-input bg-background px-3 text-sm"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </div>
  );
}
