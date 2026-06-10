import { ActivityType } from "@prisma/client";

import { db } from "@/lib/db";
import { createNoteSchema, type CreateNoteInput } from "@/server/validation";

import { getDemoTenantId } from "../queries/tenant";
import { actionError, actionOk, validationError } from "./result";

async function noteTargetExists({
  tenantId,
  contactId,
  leadId,
  bookingId,
}: {
  tenantId: string;
  contactId?: string;
  leadId?: string;
  bookingId?: string;
}) {
  const [contact, lead, booking] = await Promise.all([
    contactId ? db.contact.findFirst({ where: { id: contactId, tenantId } }) : null,
    leadId ? db.lead.findFirst({ where: { id: leadId, tenantId } }) : null,
    bookingId
      ? db.booking.findFirst({ where: { id: bookingId, tenantId } })
      : null,
  ]);

  return {
    contactOk: !contactId || Boolean(contact),
    leadOk: !leadId || Boolean(lead),
    bookingOk: !bookingId || Boolean(booking),
  };
}

export async function createNote(input: CreateNoteInput) {
  const parsed = createNoteSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const target = await noteTargetExists({ tenantId, ...parsed.data });

  if (!target.contactOk || !target.leadOk || !target.bookingOk) {
    return actionError({
      error: "One or more note targets were not found.",
      code: "NOT_FOUND",
    });
  }

  const note = await db.note.create({
    data: {
      tenantId,
      ...parsed.data,
    },
  });

  await db.activity.create({
    data: {
      tenantId,
      type: ActivityType.NOTE_ADDED,
      message: "Note added.",
      contactId: note.contactId,
      leadId: note.leadId,
      bookingId: note.bookingId,
    },
  });

  return actionOk(note);
}
