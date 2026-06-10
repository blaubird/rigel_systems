import type { BookingStatus } from "@prisma/client";

import { db } from "@/lib/db";

import { getDemoTenantId } from "./tenant";

export async function listBookings(params: {
  from?: Date;
  to?: Date;
  status?: BookingStatus;
  spaceId?: string;
} = {}) {
  const tenantId = await getDemoTenantId();

  return db.booking.findMany({
    where: {
      tenantId,
      status: params.status,
      spaceId: params.spaceId,
      ...(params.from || params.to
        ? {
            startAt: {
              ...(params.from ? { gte: params.from } : {}),
              ...(params.to ? { lte: params.to } : {}),
            },
          }
        : {}),
    },
    include: {
      contact: true,
      lead: true,
      space: true,
      package: true,
      bookingResources: {
        include: { resource: true },
        orderBy: { createdAt: "asc" },
      },
      bookingAddOns: {
        include: { addOn: true },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { startAt: "asc" },
  });
}

export async function getBookingById(id: string) {
  const tenantId = await getDemoTenantId();

  return db.booking.findFirst({
    where: { id, tenantId },
  });
}

export async function getBookingDetail(id: string) {
  const tenantId = await getDemoTenantId();

  return db.booking.findFirst({
    where: { id, tenantId },
    include: {
      contact: true,
      lead: true,
      space: true,
      package: true,
      bookingResources: {
        include: { resource: true },
        orderBy: { createdAt: "asc" },
      },
      bookingAddOns: {
        include: { addOn: true },
        orderBy: { createdAt: "asc" },
      },
      notesList: {
        orderBy: { createdAt: "desc" },
        include: { createdBy: true },
      },
      activities: {
        orderBy: { createdAt: "desc" },
        include: { createdBy: true },
      },
    },
  });
}
