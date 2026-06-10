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
  createBooking,
  createNote,
  updateBookingDepositStatus,
  updateBookingStatus,
} from "@/server/actions";
import {
  getBookingDetail,
  listActiveAddOns,
  listActivePackages,
  listActiveResources,
  listActiveSpaces,
  listBookings,
  listContacts,
  listLeads,
  listMessageTemplates,
} from "@/server/queries";

import { feedbackPath, getSearchParam, type SearchParams } from "../_lib/page-feedback";

export const dynamic = "force-dynamic";

const bookingStatuses = [
  "DRAFT",
  "PENDING_DEPOSIT",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;
const depositStatuses = ["NOT_REQUESTED", "REQUESTED", "PAID", "WAIVED"] as const;
const bookingTemplateTypes = [
  "BOOKING_CONFIRMATION",
  "DEPOSIT_REQUEST",
  "REMINDER",
  "FOLLOW_UP",
];

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function datetimeLocalValue(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function parseOptional(value: FormDataEntryValue | null) {
  const text = String(value ?? "");
  return text.length > 0 ? text : undefined;
}

function formDefaults(params: SearchParams, fallbackStart: Date, fallbackEnd: Date) {
  return {
    contactId: getSearchParam(params, "contactId") ?? "",
    leadId: getSearchParam(params, "leadId") ?? "",
    spaceId: getSearchParam(params, "spaceId"),
    packageId: getSearchParam(params, "packageId"),
    startAt: getSearchParam(params, "startAt") ?? datetimeLocalValue(fallbackStart),
    endAt: getSearchParam(params, "endAt") ?? datetimeLocalValue(fallbackEnd),
    status: getSearchParam(params, "status") ?? "DRAFT",
    depositStatus: getSearchParam(params, "depositStatus") ?? "NOT_REQUESTED",
    totalPrice: getSearchParam(params, "totalPrice"),
    depositAmount: getSearchParam(params, "depositAmount") ?? "0",
    notes: getSearchParam(params, "notes") ?? "",
  };
}

function bookingError(result: { error: string; code?: string }) {
  return `${result.code ? `${result.code}: ` : ""}${result.error}`;
}

function bookingFormExtras(formData: FormData) {
  return {
    contactId: parseOptional(formData.get("contactId")),
    leadId: parseOptional(formData.get("leadId")),
    spaceId: parseOptional(formData.get("spaceId")),
    packageId: parseOptional(formData.get("packageId")),
    startAt: parseOptional(formData.get("startAt")),
    endAt: parseOptional(formData.get("endAt")),
    status: parseOptional(formData.get("status")),
    depositStatus: parseOptional(formData.get("depositStatus")),
    totalPrice: parseOptional(formData.get("totalPrice")),
    depositAmount: parseOptional(formData.get("depositAmount")),
    notes: parseOptional(formData.get("notes")),
  };
}

async function createBookingForm(formData: FormData) {
  "use server";

  const resourceIds = formData.getAll("resourceId").map(String);
  const resourceQuantities = formData.getAll("resourceQuantity").map(Number);
  const addOnIds = formData.getAll("addOnId").map(String);
  const result = await createBooking({
    contactId: parseOptional(formData.get("contactId")),
    leadId: parseOptional(formData.get("leadId")),
    spaceId: String(formData.get("spaceId") ?? ""),
    packageId: parseOptional(formData.get("packageId")),
    startAt: new Date(String(formData.get("startAt"))),
    endAt: new Date(String(formData.get("endAt"))),
    totalPrice: Number(formData.get("totalPrice") ?? 0),
    depositAmount: Number(formData.get("depositAmount") ?? 0),
    depositStatus: String(formData.get("depositStatus") ?? "NOT_REQUESTED") as never,
    status: String(formData.get("status") ?? "DRAFT") as never,
    notes: String(formData.get("notes") ?? ""),
    resources: resourceIds
      .map((resourceId, index) => ({
        resourceId,
        quantity: resourceQuantities[index] ?? 0,
        price: 0,
      }))
      .filter((resource) => resource.quantity > 0),
    addOns: addOnIds.map((addOnId) => ({
      addOnId,
      quantity: 1,
      price: 0,
    })),
  });

  revalidatePath("/bookings");
  redirect(
    feedbackPath(
      "/bookings",
      result.ok
        ? { success: "Booking created." }
        : { error: bookingError(result) },
      result.ok ? { booking: result.data.id } : bookingFormExtras(formData)
    )
  );
}

async function createConflictTestForm(formData: FormData) {
  "use server";

  const result = await createBooking({
    contactId: parseOptional(formData.get("contactId")),
    leadId: parseOptional(formData.get("leadId")),
    spaceId: String(formData.get("spaceId") ?? ""),
    startAt: new Date(String(formData.get("startAt"))),
    endAt: new Date(String(formData.get("endAt"))),
    totalPrice: 99,
    status: "CONFIRMED" as never,
  });

  revalidatePath("/bookings");
  redirect(
    feedbackPath(
      "/bookings",
      result.ok
        ? { success: "Conflict test unexpectedly created a booking." }
        : { error: bookingError(result) }
    )
  );
}

async function bookingStatusForm(formData: FormData) {
  "use server";

  const bookingId = String(formData.get("bookingId") ?? "");
  const status = String(formData.get("status") ?? "CONFIRMED") as never;
  const result = await updateBookingStatus(bookingId, status);

  revalidatePath("/bookings");
  redirect(
    feedbackPath(
      "/bookings",
      result.ok ? { success: "Booking status updated." } : { error: bookingError(result) },
      { booking: bookingId }
    )
  );
}

async function depositStatusForm(formData: FormData) {
  "use server";

  const bookingId = String(formData.get("bookingId") ?? "");
  const depositStatus = String(formData.get("depositStatus") ?? "NOT_REQUESTED");
  const result = await updateBookingDepositStatus(bookingId, depositStatus as never);

  revalidatePath("/bookings");
  redirect(
    feedbackPath(
      "/bookings",
      result.ok ? { success: "Deposit status updated." } : { error: result.error },
      { booking: bookingId }
    )
  );
}

async function addBookingNoteForm(formData: FormData) {
  "use server";

  const bookingId = String(formData.get("bookingId") ?? "");
  const result = await createNote({
    bookingId,
    body: String(formData.get("body") ?? ""),
  });

  revalidatePath("/bookings");
  redirect(
    feedbackPath(
      "/bookings",
      result.ok ? { success: "Booking note added." } : { error: result.error },
      { booking: bookingId }
    )
  );
}

export default async function BookingsPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const params = searchParams ? await searchParams : {};
  const selectedBookingId = getSearchParam(params, "booking");
  const [
    bookings,
    contacts,
    leads,
    spaces,
    packages,
    resources,
    addOns,
    templates,
    selectedBooking,
  ] = await Promise.all([
    listBookings(),
    listContacts({ limit: 100 }),
    listLeads({ limit: 100 }),
    listActiveSpaces(),
    listActivePackages(),
    listActiveResources(),
    listActiveAddOns(),
    listMessageTemplates(),
    selectedBookingId ? getBookingDetail(selectedBookingId) : Promise.resolve(null),
  ]);
  const error = getSearchParam(params, "error");
  const success = getSearchParam(params, "success");
  const conflictSeed = bookings.find(
    (booking) => booking.status === "CONFIRMED"
  );
  const defaultPackage = packages[0];
  const startDefault = conflictSeed
    ? new Date(conflictSeed.endAt.getTime() + 2 * 60 * 60_000)
    : new Date("2026-06-10T10:00:00.000Z");
  const endDefault = new Date(
    startDefault.getTime() + (defaultPackage?.durationMinutes ?? 60) * 60_000
  );
  const defaults = formDefaults(params, startDefault, endDefault);
  const defaultTotalPrice =
    defaults.totalPrice ?? defaultPackage?.basePrice.toNumber().toString() ?? "0";
  const bookingTemplates = templates.filter((template) =>
    bookingTemplateTypes.includes(template.type)
  );

  return (
    <>
      <AppNav />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold">Bookings</h1>
          <p className="text-sm text-muted-foreground">
            {bookings.length} bookings loaded from the demo tenant.
          </p>
        </div>
        <ActionFeedback error={error} success={success} />

        <Card>
          <CardHeader>
            <CardTitle>Create booking</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createBookingForm} className="grid gap-4 md:grid-cols-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="contactId">Contact</Label>
                <select
                  id="contactId"
                  name="contactId"
                  defaultValue={defaults.contactId}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">No contact</option>
                  {contacts.map((contact) => (
                    <option key={contact.id} value={contact.id}>
                      {contact.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="leadId">Lead</Label>
                <select
                  id="leadId"
                  name="leadId"
                  defaultValue={defaults.leadId}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">No lead</option>
                  {leads.map((lead) => (
                    <option key={lead.id} value={lead.id}>
                      {lead.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="spaceId">Space</Label>
                <select
                  id="spaceId"
                  name="spaceId"
                  required
                  defaultValue={defaults.spaceId ?? spaces[0]?.id}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {spaces.map((space) => (
                    <option key={space.id} value={space.id}>
                      {space.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="packageId">Package</Label>
                <select
                  id="packageId"
                  name="packageId"
                  defaultValue={defaults.packageId ?? defaultPackage?.id ?? ""}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">No package</option>
                  {packages.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                {defaultPackage ? (
                  <p className="text-xs text-muted-foreground">
                    Default: {defaultPackage.durationMinutes} min, $
                    {defaultPackage.basePrice.toNumber()}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="startAt">Start</Label>
                <Input
                  id="startAt"
                  name="startAt"
                  type="datetime-local"
                  defaultValue={defaults.startAt}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="endAt">End</Label>
                <Input
                  id="endAt"
                  name="endAt"
                  type="datetime-local"
                  defaultValue={defaults.endAt}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  name="status"
                  defaultValue={defaults.status}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {bookingStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="depositStatus">Deposit</Label>
                <select
                  id="depositStatus"
                  name="depositStatus"
                  defaultValue={defaults.depositStatus}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {depositStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="totalPrice">Total price</Label>
                <Input
                  id="totalPrice"
                  name="totalPrice"
                  type="number"
                  defaultValue={defaultTotalPrice}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="depositAmount">Deposit amount</Label>
                <Input
                  id="depositAmount"
                  name="depositAmount"
                  type="number"
                  defaultValue={defaults.depositAmount}
                />
              </div>
              <div className="flex flex-col gap-2 md:col-span-2">
                <Label>Resources</Label>
                <div className="grid gap-2 rounded-md border border-border p-3 text-sm md:grid-cols-2">
                  {resources.map((resource) => (
                    <label key={resource.id} className="grid grid-cols-[1fr_72px] gap-2">
                      <span>
                        {resource.name} ({resource.quantity})
                      </span>
                      <span className="flex items-center gap-1">
                        <input type="hidden" name="resourceId" value={resource.id} />
                        <Input
                          aria-label={`${resource.name} quantity`}
                          name="resourceQuantity"
                          type="number"
                          min="0"
                          max={resource.quantity}
                          defaultValue="0"
                          className="h-8"
                        />
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2 md:col-span-2">
                <Label>Add-ons</Label>
                <div className="grid gap-2 rounded-md border border-border p-3 text-sm md:grid-cols-2">
                  {addOns.map((addOn) => (
                    <label key={addOn.id} className="flex items-center gap-2">
                      <input type="checkbox" name="addOnId" value={addOn.id} />
                      {addOn.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2 md:col-span-4">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  name="notes"
                  rows={2}
                  defaultValue={defaults.notes}
                />
              </div>
              <div className="md:col-span-4">
                <Button type="submit">Create booking</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {conflictSeed ? (
          <Card>
            <CardHeader>
              <CardTitle>Conflict smoke action</CardTitle>
            </CardHeader>
            <CardContent>
              <form action={createConflictTestForm} className="flex flex-wrap gap-2">
                <input type="hidden" name="contactId" value={conflictSeed.contactId ?? ""} />
                <input type="hidden" name="leadId" value={conflictSeed.leadId ?? ""} />
                <input type="hidden" name="spaceId" value={conflictSeed.spaceId} />
                <input
                  type="hidden"
                  name="startAt"
                  value={conflictSeed.startAt.toISOString()}
                />
                <input
                  type="hidden"
                  name="endAt"
                  value={conflictSeed.endAt.toISOString()}
                />
                <Button type="submit" variant="outline">
                  Create conflicting confirmed booking
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
          <Card>
            <CardHeader>
              <CardTitle>Booking list</CardTitle>
            </CardHeader>
            <CardContent>
              {bookings.length === 0 ? (
                <EmptyState message="No bookings yet." />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>Client / lead</TableHead>
                      <TableHead>Space</TableHead>
                      <TableHead>Package</TableHead>
                      <TableHead>Resources</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Deposit</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings.map((booking) => (
                      <TableRow key={booking.id}>
                        <TableCell>
                          <div className="flex flex-col">
                            <Link href={`/bookings?booking=${booking.id}`}>
                              {formatDate(booking.startAt)}
                            </Link>
                            <span className="text-muted-foreground">
                              to {formatDate(booking.endAt)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span>{booking.contact?.name ?? "-"}</span>
                            <span className="text-muted-foreground">
                              {booking.lead?.name ?? ""}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>{booking.space.name}</TableCell>
                        <TableCell>{booking.package?.name ?? "-"}</TableCell>
                        <TableCell>
                          {booking.bookingResources.length === 0
                            ? "-"
                            : booking.bookingResources
                                .map((item) => `${item.resource.name} x${item.quantity}`)
                                .join(", ")}
                        </TableCell>
                        <TableCell>
                          <StatusBadge value={booking.status} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge value={booking.depositStatus} />
                        </TableCell>
                        <TableCell>${booking.totalPrice.toNumber()}</TableCell>
                        <TableCell>
                          <Link className="text-sm underline" href={`/bookings?booking=${booking.id}`}>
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
              <CardTitle>Booking detail</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              {!selectedBooking ? (
                <EmptyState message="Select a booking to manage it." />
              ) : (
                <>
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-medium">
                          {selectedBooking.contact?.name ??
                            selectedBooking.lead?.name ??
                            "Booking"}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(selectedBooking.startAt)} to{" "}
                          {formatDate(selectedBooking.endAt)}
                        </p>
                      </div>
                      <StatusBadge value={selectedBooking.status} />
                    </div>
                    <div className="grid gap-1 text-sm">
                      <p>Contact: {selectedBooking.contact?.email ?? selectedBooking.contact?.phone ?? "-"}</p>
                      <p>
                        Linked lead:{" "}
                        {selectedBooking.lead ? (
                          <Link className="underline" href={`/leads?lead=${selectedBooking.lead.id}`}>
                            {selectedBooking.lead.name}
                          </Link>
                        ) : (
                          "-"
                        )}
                      </p>
                      <p>Space: {selectedBooking.space.name}</p>
                      <p>Package: {selectedBooking.package?.name ?? "-"}</p>
                      <p>Total: ${selectedBooking.totalPrice.toNumber()}</p>
                      <p>Deposit amount: ${selectedBooking.depositAmount.toNumber()}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <StatusBadge value={selectedBooking.depositStatus} />
                      {selectedBooking.bookingResources.map((item) => (
                        <StatusBadge
                          key={item.id}
                          value={`${item.resource.name} x${item.quantity}`}
                        />
                      ))}
                      {selectedBooking.bookingAddOns.map((item) => (
                        <StatusBadge
                          key={item.id}
                          value={`${item.addOn.name} x${item.quantity}`}
                        />
                      ))}
                    </div>
                  </div>

                  <form action={bookingStatusForm} className="grid gap-2">
                    <input type="hidden" name="bookingId" value={selectedBooking.id} />
                    <Label>Booking status</Label>
                    <div className="flex flex-wrap gap-2">
                      <select
                        name="status"
                        defaultValue={selectedBooking.status}
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        {bookingStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>
                      <Button type="submit" size="sm">
                        Set status
                      </Button>
                    </div>
                  </form>

                  <form action={depositStatusForm} className="grid gap-2">
                    <input type="hidden" name="bookingId" value={selectedBooking.id} />
                    <Label>Deposit status</Label>
                    <div className="flex flex-wrap gap-2">
                      <select
                        name="depositStatus"
                        defaultValue={selectedBooking.depositStatus}
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        {depositStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>
                      <Button type="submit" size="sm" variant="outline">
                        Set deposit
                      </Button>
                    </div>
                  </form>

                  <form action={addBookingNoteForm} className="grid gap-2">
                    <input type="hidden" name="bookingId" value={selectedBooking.id} />
                    <Label htmlFor="booking-note">Add note</Label>
                    <Textarea id="booking-note" name="body" rows={3} required />
                    <Button type="submit" size="sm">
                      Add note
                    </Button>
                  </form>

                  <section className="flex flex-col gap-2">
                    <h3 className="font-medium">Notes</h3>
                    {selectedBooking.notesList.length === 0 ? (
                      <EmptyState message="No booking notes yet." />
                    ) : (
                      <ul className="flex flex-col gap-2 text-sm">
                        {selectedBooking.notesList.map((note) => (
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
                      {bookingTemplates.map((template) => (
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
                    {selectedBooking.activities.length === 0 ? (
                      <EmptyState message="No activity yet." />
                    ) : (
                      <ul className="flex flex-col gap-2 text-sm">
                        {selectedBooking.activities.slice(0, 5).map((activity) => (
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
      </main>
    </>
  );
}
