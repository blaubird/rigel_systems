import {
  ActivityType,
  BookingStatus,
  DepositStatus,
  LeadStatus,
} from "@prisma/client";

import { db } from "@/lib/db";
import { checkBookingConflicts } from "@/features/bookings/conflicts";
import { isBlockingBookingStatus } from "@/features/bookings/conflicts/status";
import {
  convertLeadToBookingDraftSchema,
  type ConvertLeadToBookingDraftInput,
  createBookingSchema,
  type CreateBookingInput,
  updateBookingSchema,
  type UpdateBookingInput,
} from "@/server/validation";

import { getDemoTenantId } from "../queries/tenant";
import { actionError, actionOk, validationError } from "./result";

function hasOwn(object: object, key: string) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function conflictError(messages: string[]) {
  return actionError({
    error: [
      "Booking conflicts with existing availability.",
      ...messages,
    ].join(" | "),
    code: "BOOKING_CONFLICT",
  });
}

async function bookingExistsInTenant(id: string, tenantId: string) {
  return db.booking.findFirst({
    where: { id, tenantId },
    include: {
      bookingResources: true,
      bookingAddOns: true,
    },
  });
}

export async function createBooking(input: CreateBookingInput) {
  const parsed = createBookingSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const data = parsed.data;

  if (isBlockingBookingStatus(data.status)) {
    const conflicts = await checkBookingConflicts({
      tenantId,
      spaceId: data.spaceId,
      startAt: data.startAt,
      endAt: data.endAt,
      resources: data.resources,
    });

    if (conflicts.hasConflicts) {
      return conflictError(conflicts.conflicts.map((conflict) => conflict.message));
    }
  }

  const booking = await db.$transaction(async (tx) => {
    const created = await tx.booking.create({
      data: {
        tenantId,
        contactId: data.contactId,
        leadId: data.leadId,
        spaceId: data.spaceId,
        packageId: data.packageId,
        startAt: data.startAt,
        endAt: data.endAt,
        totalPrice: data.totalPrice,
        depositAmount: data.depositAmount,
        depositStatus: data.depositStatus,
        status: data.status,
        notes: data.notes,
        bookingResources: {
          create: data.resources.map((resource) => ({
            tenantId,
            resourceId: resource.resourceId,
            quantity: resource.quantity,
            price: resource.price,
          })),
        },
        bookingAddOns: {
          create: data.addOns.map((addOn) => ({
            tenantId,
            addOnId: addOn.addOnId,
            quantity: addOn.quantity,
            price: addOn.price,
          })),
        },
      },
    });

    await tx.activity.create({
      data: {
        tenantId,
        type: ActivityType.BOOKING_CREATED,
        message: `Booking created with status ${created.status}.`,
        bookingId: created.id,
        leadId: created.leadId,
        contactId: created.contactId,
      },
    });

    return created;
  });

  return actionOk(booking);
}

export async function updateBooking(id: string, input: UpdateBookingInput) {
  const parsed = updateBookingSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const existing = await bookingExistsInTenant(id, tenantId);

  if (!existing) {
    return actionError({ error: "Booking not found.", code: "NOT_FOUND" });
  }

  const data = parsed.data;
  const nextStatus = data.status ?? existing.status;
  const nextStartAt = data.startAt ?? existing.startAt;
  const nextEndAt = data.endAt ?? existing.endAt;
  const nextSpaceId = data.spaceId ?? existing.spaceId;
  const resourcesWereProvided = hasOwn(input, "resources");
  const addOnsWereProvided = hasOwn(input, "addOns");
  const nextResources = resourcesWereProvided
    ? data.resources ?? []
    : existing.bookingResources.map((resource) => ({
        resourceId: resource.resourceId,
        quantity: resource.quantity,
      }));

  if (isBlockingBookingStatus(nextStatus)) {
    const conflicts = await checkBookingConflicts({
      tenantId,
      bookingIdToExclude: id,
      spaceId: nextSpaceId,
      startAt: nextStartAt,
      endAt: nextEndAt,
      resources: nextResources,
    });

    if (conflicts.hasConflicts) {
      return conflictError(conflicts.conflicts.map((conflict) => conflict.message));
    }
  }

  const booking = await db.$transaction(async (tx) => {
    const updated = await tx.booking.update({
      where: { id },
      data: {
        contactId: data.contactId,
        leadId: data.leadId,
        spaceId: data.spaceId,
        packageId: data.packageId,
        startAt: data.startAt,
        endAt: data.endAt,
        totalPrice: data.totalPrice,
        depositAmount: data.depositAmount,
        depositStatus: data.depositStatus,
        status: data.status,
        notes: data.notes,
      },
    });

    if (resourcesWereProvided) {
      await tx.bookingResource.deleteMany({ where: { tenantId, bookingId: id } });
      await tx.bookingResource.createMany({
        data: (data.resources ?? []).map((resource) => ({
          tenantId,
          bookingId: id,
          resourceId: resource.resourceId,
          quantity: resource.quantity,
          price: resource.price,
        })),
      });
    }

    if (addOnsWereProvided) {
      await tx.bookingAddOn.deleteMany({ where: { tenantId, bookingId: id } });
      await tx.bookingAddOn.createMany({
        data: (data.addOns ?? []).map((addOn) => ({
          tenantId,
          bookingId: id,
          addOnId: addOn.addOnId,
          quantity: addOn.quantity,
          price: addOn.price,
        })),
      });
    }

    await tx.activity.create({
      data: {
        tenantId,
        type: ActivityType.BOOKING_UPDATED,
        message: "Booking updated.",
        bookingId: id,
        leadId: updated.leadId,
        contactId: updated.contactId,
      },
    });

    return updated;
  });

  return actionOk(booking);
}

async function setBookingStatus({
  id,
  status,
  message,
  data = {},
}: {
  id: string;
  status: BookingStatus;
  message: string;
  data?: { cancelledAt?: Date | null; completedAt?: Date | null };
}) {
  const tenantId = await getDemoTenantId();
  const existing = await bookingExistsInTenant(id, tenantId);

  if (!existing) {
    return actionError({ error: "Booking not found.", code: "NOT_FOUND" });
  }

  const booking = await db.$transaction(async (tx) => {
    const updated = await tx.booking.update({
      where: { id },
      data: {
        status,
        ...data,
      },
    });

    await tx.activity.create({
      data: {
        tenantId,
        type: ActivityType.BOOKING_UPDATED,
        message,
        bookingId: id,
        leadId: updated.leadId,
        contactId: updated.contactId,
      },
    });

    return updated;
  });

  return actionOk(booking);
}

export async function cancelBooking(id: string) {
  return setBookingStatus({
    id,
    status: BookingStatus.CANCELLED,
    message: "Booking cancelled.",
    data: { cancelledAt: new Date() },
  });
}

export async function markBookingCompleted(id: string) {
  return setBookingStatus({
    id,
    status: BookingStatus.COMPLETED,
    message: "Booking completed.",
    data: { completedAt: new Date() },
  });
}

export async function markBookingNoShow(id: string) {
  return setBookingStatus({
    id,
    status: BookingStatus.NO_SHOW,
    message: "Booking marked as no-show.",
  });
}

export async function updateBookingStatus(id: string, status: BookingStatus) {
  const tenantId = await getDemoTenantId();
  const existing = await bookingExistsInTenant(id, tenantId);

  if (!existing) {
    return actionError({ error: "Booking not found.", code: "NOT_FOUND" });
  }

  if (isBlockingBookingStatus(status)) {
    const conflicts = await checkBookingConflicts({
      tenantId,
      bookingIdToExclude: id,
      spaceId: existing.spaceId,
      startAt: existing.startAt,
      endAt: existing.endAt,
      resources: existing.bookingResources.map((resource) => ({
        resourceId: resource.resourceId,
        quantity: resource.quantity,
      })),
    });

    if (conflicts.hasConflicts) {
      return conflictError(conflicts.conflicts.map((conflict) => conflict.message));
    }
  }

  const messages: Record<BookingStatus, string> = {
    [BookingStatus.DRAFT]: "Booking moved to draft.",
    [BookingStatus.PENDING_DEPOSIT]: "Booking moved to pending deposit.",
    [BookingStatus.CONFIRMED]: "Booking confirmed.",
    [BookingStatus.COMPLETED]: "Booking completed.",
    [BookingStatus.CANCELLED]: "Booking cancelled.",
    [BookingStatus.NO_SHOW]: "Booking marked as no-show.",
  };

  const booking = await db.$transaction(async (tx) => {
    const updated = await tx.booking.update({
      where: { id },
      data: {
        status,
        completedAt: status === BookingStatus.COMPLETED ? new Date() : null,
        cancelledAt: status === BookingStatus.CANCELLED ? new Date() : null,
      },
    });

    await tx.activity.create({
      data: {
        tenantId,
        type: ActivityType.BOOKING_UPDATED,
        message: messages[status],
        bookingId: id,
        leadId: updated.leadId,
        contactId: updated.contactId,
        metadata: { from: existing.status, to: status },
      },
    });

    return updated;
  });

  return actionOk(booking);
}

export async function updateBookingDepositStatus(
  id: string,
  depositStatus: DepositStatus
) {
  const tenantId = await getDemoTenantId();
  const existing = await bookingExistsInTenant(id, tenantId);

  if (!existing) {
    return actionError({ error: "Booking not found.", code: "NOT_FOUND" });
  }

  const booking = await db.$transaction(async (tx) => {
    const updated = await tx.booking.update({
      where: { id },
      data: { depositStatus },
    });

    await tx.activity.create({
      data: {
        tenantId,
        type: ActivityType.DEPOSIT_UPDATED,
        message: `Deposit status changed to ${depositStatus}.`,
        bookingId: id,
        leadId: updated.leadId,
        contactId: updated.contactId,
        metadata: { from: existing.depositStatus, to: depositStatus },
      },
    });

    return updated;
  });

  return actionOk(booking);
}

export async function convertLeadToBookingDraft(
  leadId: string,
  input: ConvertLeadToBookingDraftInput
) {
  const parsed = convertLeadToBookingDraftSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const lead = await db.lead.findFirst({ where: { id: leadId, tenantId } });

  if (!lead) {
    return actionError({ error: "Lead not found.", code: "NOT_FOUND" });
  }

  const data = parsed.data;
  const startAt = data.startAt ?? lead.requestedStart ?? new Date();
  const endAt =
    data.endAt ??
    lead.requestedEnd ??
    new Date(startAt.getTime() + 60 * 60_000);

  if (startAt >= endAt) {
    return actionError({
      error: "Booking draft time range is invalid.",
      code: "VALIDATION_ERROR",
    });
  }

  const booking = await db.$transaction(async (tx) => {
    let contactId = data.contactId ?? lead.contactId;

    if (!contactId) {
      const contact = await tx.contact.create({
        data: {
          tenantId,
          name: lead.name,
          email: lead.email,
          phone: lead.phone,
          socialHandle: lead.socialHandle,
          notes: lead.notes,
        },
      });
      contactId = contact.id;

      await tx.lead.update({
        where: { id: lead.id },
        data: { contactId },
      });
    }

    const created = await tx.booking.create({
      data: {
        tenantId,
        contactId,
        leadId: lead.id,
        spaceId: data.spaceId,
        packageId: data.packageId,
        startAt,
        endAt,
        totalPrice: data.totalPrice,
        depositAmount: 0,
        depositStatus: DepositStatus.NOT_REQUESTED,
        status: BookingStatus.DRAFT,
        notes:
          data.notes ??
          `Draft converted from lead: ${lead.requestedService ?? lead.name}`,
      },
    });

    await tx.lead.update({
      where: { id: lead.id },
      data: { status: LeadStatus.BOOKING_PENDING },
    });

    await tx.activity.create({
      data: {
        tenantId,
        type: ActivityType.BOOKING_CREATED,
        message: "Lead converted to draft booking.",
        leadId: lead.id,
        contactId,
        bookingId: created.id,
      },
    });

    return created;
  });

  return actionOk(booking);
}
