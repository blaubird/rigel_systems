import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { AppNav } from "@/components/layout/app-nav";
import { ActionFeedback } from "@/components/shared/action-error";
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
import { updateTenantSettings } from "@/server/actions";
import { getPilotConfigurationStatus } from "@/server/queries";

import { feedbackPath, getSearchParam, type SearchParams } from "../_lib/page-feedback";

export const dynamic = "force-dynamic";

async function updateTenantSettingsForm(formData: FormData) {
  "use server";

  const result = await updateTenantSettings({
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
  });

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  redirect(
    feedbackPath(
      "/settings",
      result.ok
        ? { success: "Studio settings updated." }
        : { error: result.error }
    )
  );
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const params = searchParams ? await searchParams : {};
  const status = await getPilotConfigurationStatus();
  const error = getSearchParam(params, "error");
  const success = getSearchParam(params, "success");

  return (
    <>
      <AppNav />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Configure the pilot studio tenant and readiness checklist.
          </p>
        </div>
        <ActionFeedback error={error} success={success} />

        <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
          <Card>
            <CardHeader>
              <CardTitle>Studio</CardTitle>
            </CardHeader>
            <CardContent>
              <form action={updateTenantSettingsForm} className="grid gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="name">Studio name</Label>
                  <Input id="name" name="name" defaultValue={status.tenant.name} required />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="slug">Tenant slug</Label>
                  <Input id="slug" name="slug" defaultValue={status.tenant.slug} required />
                </div>
                <Button type="submit">Save settings</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-3">
                <span>Pilot checklist</span>
                <StatusBadge value={status.ready ? "Ready" : "Needs setup"} />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-3 text-sm">
                {status.checklist.map((item) => (
                  <li
                    key={item.key}
                    className="flex items-center justify-between gap-3 border-b border-border pb-2 last:border-0"
                  >
                    <span>{item.label}</span>
                    <span className="flex items-center gap-2">
                      <span className="text-muted-foreground">{item.value}</span>
                      <StatusBadge value={item.ok ? "OK" : "Missing"} />
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}
