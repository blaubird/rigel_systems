import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { AppNav } from "@/components/layout/app-nav";
import { ActionFeedback } from "@/components/shared/action-error";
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
import { createContact } from "@/server/actions";
import { getContactById, listContacts } from "@/server/queries";

import { feedbackPath, getSearchParam, type SearchParams } from "../_lib/page-feedback";

export const dynamic = "force-dynamic";

async function createContactForm(formData: FormData) {
  "use server";

  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const result = await createContact({
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    socialHandle: String(formData.get("socialHandle") ?? ""),
    tags,
    notes: String(formData.get("notes") ?? ""),
  });

  revalidatePath("/clients");
  redirect(
    feedbackPath("/clients", result.ok
      ? { success: "Contact created." }
      : { error: result.error })
  );
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default async function ClientsPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const params = searchParams ? await searchParams : {};
  const contacts = await listContacts({ limit: 100 });
  const selectedContactId =
    getSearchParam(params, "contactId") ?? contacts[0]?.id;
  const selectedContact = selectedContactId
    ? await getContactById(selectedContactId)
    : null;
  const error = getSearchParam(params, "error");
  const success = getSearchParam(params, "success");

  return (
    <>
      <AppNav />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold">Clients</h1>
          <p className="text-sm text-muted-foreground">
            {contacts.length} contacts loaded from the demo tenant.
          </p>
        </div>
        <ActionFeedback error={error} success={success} />

        <Card>
          <CardHeader>
            <CardTitle>Create contact</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createContactForm} className="grid gap-4 md:grid-cols-3">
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
                <Label htmlFor="tags">Tags</Label>
                <Input id="tags" name="tags" placeholder="podcast, repeat" />
              </div>
              <div className="flex flex-col gap-2 md:col-span-3">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" rows={2} />
              </div>
              <div className="md:col-span-3">
                <Button type="submit">Create contact</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <Card>
            <CardHeader>
              <CardTitle>Contact list</CardTitle>
            </CardHeader>
            <CardContent>
              {contacts.length === 0 ? (
                <EmptyState message="No contacts yet." />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Social</TableHead>
                      <TableHead>Tags</TableHead>
                      <TableHead>Detail</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contacts.map((contact) => (
                      <TableRow key={contact.id}>
                        <TableCell className="font-medium">{contact.name}</TableCell>
                        <TableCell>{contact.email ?? "-"}</TableCell>
                        <TableCell>{contact.phone ?? "-"}</TableCell>
                        <TableCell>{contact.socialHandle ?? "-"}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {contact.tags.map((tag) => (
                              <StatusBadge key={tag} value={tag} />
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/clients?contactId=${contact.id}`}>
                              Open
                            </Link>
                          </Button>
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
              <CardTitle>Contact detail</CardTitle>
            </CardHeader>
            <CardContent>
              {!selectedContact ? (
                <EmptyState message="Select a contact to see details." />
              ) : (
                <div className="flex flex-col gap-4 text-sm">
                  <div>
                    <h2 className="font-medium">{selectedContact.name}</h2>
                    <p className="text-muted-foreground">
                      {selectedContact.email ?? "-"} ·{" "}
                      {selectedContact.phone ?? "-"}
                    </p>
                  </div>
                  <div>
                    <h3 className="mb-2 font-medium">Related bookings</h3>
                    <div className="flex flex-col gap-2">
                      {selectedContact.bookings.length === 0 ? (
                        <p className="text-muted-foreground">No bookings.</p>
                      ) : (
                        selectedContact.bookings.map((booking) => (
                          <div
                            key={booking.id}
                            className="rounded-md border border-border p-2"
                          >
                            <div>{formatDate(booking.startAt)}</div>
                            <StatusBadge value={booking.status} />
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  <div>
                    <h3 className="mb-2 font-medium">Notes</h3>
                    <p className="text-muted-foreground">
                      {selectedContact.notes ?? "No contact notes."}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}
