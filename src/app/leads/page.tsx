import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { AppNav } from "@/components/layout/app-nav";
import { ActionFeedback } from "@/components/shared/action-error";
import { CopyButton } from "@/components/shared/copy-button";
import { EmptyState } from "@/components/shared/empty-state";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  convertLeadToBookingDraft,
  createLead,
  createNote,
  updateLeadStatus,
} from "@/server/actions";
import {
  getLeadById,
  listActivePackages,
  listActiveSpaces,
  listLeads,
  listMessageTemplates,
  listPipelineStages,
} from "@/server/queries";

import { feedbackPath, getSearchParam, type SearchParams } from "../_lib/page-feedback";

export const dynamic = "force-dynamic";

const leadSources = [
  "INSTAGRAM",
  "WHATSAPP",
  "WEBSITE",
  "REFERRAL",
  "WALK_IN",
  "PHONE",
  "OTHER",
] as const;
const leadStatuses = [
  "NEW",
  "CONTACTED",
  "QUOTED",
  "BOOKING_PENDING",
  "BOOKED",
  "LOST",
] as const;
const lostReasons = [
  "PRICE",
  "NO_RESPONSE",
  "DATE_UNAVAILABLE",
  "CHOSE_COMPETITOR",
  "NOT_A_FIT",
  "OTHER",
] as const;
const leadTemplateTypes = ["FIRST_REPLY", "QUOTE", "LOST_LEAD_FOLLOW_UP"];

function formatDate(date: Date | null) {
  if (!date) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function parseOptionalDate(value: FormDataEntryValue | null) {
  const text = String(value ?? "");
  return text ? new Date(text) : undefined;
}

async function createLeadForm(formData: FormData) {
  "use server";

  const result = await createLead({
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    socialHandle: String(formData.get("socialHandle") ?? ""),
    source: String(formData.get("source") ?? "WEBSITE") as never,
    requestedService: String(formData.get("requestedService") ?? ""),
    nextActionAt: parseOptionalDate(formData.get("nextActionAt")),
    notes: String(formData.get("notes") ?? ""),
  });

  revalidatePath("/leads");
  redirect(
    feedbackPath(
      "/leads",
      result.ok ? { success: "Lead created." } : { error: result.error },
      result.ok ? { lead: result.data.id } : {}
    )
  );
}

async function updateLeadStatusForm(formData: FormData) {
  "use server";

  const leadId = String(formData.get("leadId") ?? "");
  const status = String(formData.get("status") ?? "NEW") as never;
  const lostReasonValue = String(formData.get("lostReason") ?? "");
  const result = await updateLeadStatus(
    leadId,
    status,
    lostReasonValue ? (lostReasonValue as never) : undefined
  );

  revalidatePath("/leads");
  redirect(
    feedbackPath(
      "/leads",
      result.ok ? { success: "Lead status updated." } : { error: result.error },
      { lead: leadId }
    )
  );
}

async function addLeadNoteForm(formData: FormData) {
  "use server";

  const leadId = String(formData.get("leadId") ?? "");
  const result = await createNote({
    leadId,
    body: String(formData.get("body") ?? ""),
  });

  revalidatePath("/leads");
  redirect(
    feedbackPath(
      "/leads",
      result.ok ? { success: "Lead note added." } : { error: result.error },
      { lead: leadId }
    )
  );
}

async function convertLeadForm(formData: FormData) {
  "use server";

  const leadId = String(formData.get("leadId") ?? "");
  const spaceId = String(formData.get("spaceId") ?? "");
  const packageId = String(formData.get("packageId") ?? "");
  const result = await convertLeadToBookingDraft(leadId, {
    spaceId,
    packageId: packageId || undefined,
    totalPrice: Number(formData.get("totalPrice") ?? 0),
  });

  revalidatePath("/leads");
  revalidatePath("/bookings");
  redirect(
    feedbackPath(
      "/leads",
      result.ok
        ? { success: "Lead converted to draft booking." }
        : { error: result.error },
      result.ok ? { lead: leadId, booking: result.data.id } : { lead: leadId }
    )
  );
}

export default async function LeadsPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const params = searchParams ? await searchParams : {};
  const selectedLeadId = getSearchParam(params, "lead");
  const createdBookingId = getSearchParam(params, "booking");
  const [leads, stages, spaces, packages, templates, selectedLead] =
    await Promise.all([
      listLeads({ limit: 100 }),
      listPipelineStages(),
      listActiveSpaces(),
      listActivePackages(),
      listMessageTemplates(),
      selectedLeadId ? getLeadById(selectedLeadId) : Promise.resolve(null),
    ]);
  const defaultSpace = spaces[0];
  const defaultPackage = packages[0];
  const error = getSearchParam(params, "error");
  const success = getSearchParam(params, "success");
  const leadTemplates = templates.filter((template) =>
    leadTemplateTypes.includes(template.type)
  );

  return (
    <>
      <AppNav />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold">Leads</h1>
          <p className="text-sm text-muted-foreground">
            {leads.length} leads loaded from the demo tenant.
          </p>
        </div>
        <ActionFeedback error={error} success={success} />
        {createdBookingId ? (
          <div className="rounded-lg border border-border bg-muted p-3 text-sm">
            Draft booking created.{" "}
            <Link className="underline" href={`/bookings?booking=${createdBookingId}`}>
              Open created booking
            </Link>
          </div>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Create lead</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createLeadForm} className="grid gap-4 md:grid-cols-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="socialHandle">Social</Label>
                <Input id="socialHandle" name="socialHandle" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="source">Source</Label>
                <select
                  id="source"
                  name="source"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {leadSources.map((source) => (
                    <option key={source} value={source}>
                      {source.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="requestedService">Requested service</Label>
                <Input id="requestedService" name="requestedService" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="nextActionAt">Next action</Label>
                <Input id="nextActionAt" name="nextActionAt" type="datetime-local" />
              </div>
              <div className="flex flex-col gap-2 md:col-span-3">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" rows={2} />
              </div>
              <div className="md:col-span-3">
                <Button type="submit">Create lead</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
          <Card>
            <CardHeader>
              <CardTitle>Lead list</CardTitle>
            </CardHeader>
            <CardContent>
              {leads.length === 0 ? (
                <EmptyState message="No leads yet." />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Service</TableHead>
                      <TableHead>Next action</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leads.map((lead) => (
                      <TableRow key={lead.id}>
                        <TableCell className="font-medium">
                          <Link href={`/leads?lead=${lead.id}`}>{lead.name}</Link>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span>{lead.email ?? "-"}</span>
                            <span className="text-muted-foreground">
                              {lead.phone ?? lead.socialHandle ?? ""}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>{lead.source.replaceAll("_", " ")}</TableCell>
                        <TableCell>
                          <StatusBadge value={lead.status} />
                        </TableCell>
                        <TableCell>{lead.requestedService ?? "-"}</TableCell>
                        <TableCell>{formatDate(lead.nextActionAt)}</TableCell>
                        <TableCell>
                          <Link className="text-sm underline" href={`/leads?lead=${lead.id}`}>
                            View workflow
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lead detail</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              {!selectedLead ? (
                <EmptyState message="Select a lead to work its next step." />
              ) : (
                <>
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-medium">{selectedLead.name}</h2>
                        <p className="text-sm text-muted-foreground">
                          {selectedLead.email ?? selectedLead.phone ?? "No contact info"}
                        </p>
                      </div>
                      <StatusBadge value={selectedLead.status} />
                    </div>
                    <p className="text-sm">
                      Next action: {formatDate(selectedLead.nextActionAt)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Requested: {selectedLead.requestedService ?? "-"}
                    </p>
                  </div>

                  <form action={updateLeadStatusForm} className="grid gap-2">
                    <input type="hidden" name="leadId" value={selectedLead.id} />
                    <Label>Quick status</Label>
                    <div className="flex flex-wrap gap-2">
                      <select
                        name="status"
                        defaultValue={selectedLead.status}
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        {leadStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>
                      <select
                        name="lostReason"
                        defaultValue={selectedLead.lostReason ?? ""}
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        <option value="">No lost reason</option>
                        {lostReasons.map((reason) => (
                          <option key={reason} value={reason}>
                            {reason.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>
                      <Button type="submit" size="sm">
                        Update
                      </Button>
                    </div>
                  </form>

                  <form action={convertLeadForm} className="grid gap-2">
                    <input type="hidden" name="leadId" value={selectedLead.id} />
                    <Label>Convert to booking draft</Label>
                    <div className="grid gap-2">
                      <select
                        name="spaceId"
                        defaultValue={defaultSpace?.id}
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        {spaces.map((space) => (
                          <option key={space.id} value={space.id}>
                            {space.name}
                          </option>
                        ))}
                      </select>
                      <select
                        name="packageId"
                        defaultValue={defaultPackage?.id}
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        <option value="">No package</option>
                        {packages.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                      <Input
                        aria-label="Draft total price"
                        name="totalPrice"
                        type="number"
                        defaultValue="0"
                      />
                      <Button type="submit" size="sm" variant="outline">
                        Convert draft
                      </Button>
                    </div>
                  </form>

                  <form action={addLeadNoteForm} className="grid gap-2">
                    <input type="hidden" name="leadId" value={selectedLead.id} />
                    <Label htmlFor="lead-note">Add note</Label>
                    <Textarea id="lead-note" name="body" rows={3} required />
                    <Button type="submit" size="sm">
                      Add note
                    </Button>
                  </form>

                  <section className="flex flex-col gap-2">
                    <h3 className="font-medium">Notes</h3>
                    {selectedLead.notesList.length === 0 ? (
                      <EmptyState message="No lead notes yet." />
                    ) : (
                      <ul className="flex flex-col gap-2 text-sm">
                        {selectedLead.notesList.map((note) => (
                          <li key={note.id} className="border-b border-border pb-2">
                            <p>{note.body}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(note.createdAt)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className="flex flex-col gap-2">
                    <h3 className="font-medium">Relevant templates</h3>
                    <div className="flex flex-col gap-2">
                      {leadTemplates.map((template) => (
                        <div key={template.id} className="rounded-md border border-border p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium">{template.name}</span>
                            <CopyButton text={template.body} />
                          </div>
                          <p className="mt-2 whitespace-pre-wrap text-xs text-muted-foreground">
                            {template.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="flex flex-col gap-2">
                    <h3 className="font-medium">Recent activity</h3>
                    {selectedLead.activities.length === 0 ? (
                      <EmptyState message="No activity yet." />
                    ) : (
                      <ul className="flex flex-col gap-2 text-sm">
                        {selectedLead.activities.slice(0, 5).map((activity) => (
                          <li key={activity.id}>
                            <p>{activity.message}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(activity.createdAt)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Pipeline stages</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {stages.map((stage) => (
                <StatusBadge key={stage.id} value={stage.name} />
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
