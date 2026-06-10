import type { PrismaClient } from "@prisma/client";

import { intervalsOverlap, isValidBookingRange } from "./interval";
import { BLOCKING_BOOKING_STATUSES, isBlockingBookingStatus } from "./status";
import type {
  BookingConflict,
  BookingConflictCheckInput,
  BookingConflictResult,
  ConflictBookingSnapshot,
  ConflictResourceSnapshot,
} from "./types";

function normalizeRequestedResources(
  resources: BookingConflictCheckInput["resources"] = []
) {
  const quantityByResourceId = new Map<string, number>();

  for (const resource of resources) {
    if (resource.quantity <= 0) {
      continue;
    }

    quantityByResourceId.set(
      resource.resourceId,
      (quantityByResourceId.get(resource.resourceId) ?? 0) + resource.quantity
    );
  }

  return Array.from(quantityByResourceId.entries()).map(
    ([resourceId, quantity]) => ({
      resourceId,
      quantity,
    })
  );
}

function resultFromConflicts(conflicts: BookingConflict[]): BookingConflictResult {
  return {
    hasConflicts: conflicts.length > 0,
    conflicts,
  };
}

export function evaluateBookingConflictsFromSnapshot({
  input,
  existingBookings,
  resources,
}: {
  input: BookingConflictCheckInput;
  existingBookings: ConflictBookingSnapshot[];
  resources: ConflictResourceSnapshot[];
}) {
  if (!isValidBookingRange(input.startAt, input.endAt)) {
    return resultFromConflicts([
      {
        type: "INVALID_TIME_RANGE",
        message: "Booking start time must be earlier than end time.",
      },
    ]);
  }

  const conflicts: BookingConflict[] = [];
  const overlappingBlockingBookings = existingBookings.filter(
    (booking) =>
      booking.tenantId === input.tenantId &&
      booking.id !== input.bookingIdToExclude &&
      isBlockingBookingStatus(booking.status) &&
      intervalsOverlap(booking.startAt, booking.endAt, input.startAt, input.endAt)
  );

  for (const booking of overlappingBlockingBookings) {
    if (booking.spaceId !== input.spaceId) {
      continue;
    }

    conflicts.push({
      type: "SPACE_CONFLICT",
      message: "Selected space is already booked for this time range.",
      spaceId: input.spaceId,
      conflictingBookingId: booking.id,
      conflictingStartAt: booking.startAt,
      conflictingEndAt: booking.endAt,
    });
  }

  const resourceById = new Map(resources.map((resource) => [resource.id, resource]));

  for (const requestedResource of normalizeRequestedResources(input.resources)) {
    const resource = resourceById.get(requestedResource.resourceId);

    if (!resource || !resource.isActive) {
      conflicts.push({
        type: "RESOURCE_CONFLICT",
        message: "Requested resource does not exist or is inactive.",
        resourceId: requestedResource.resourceId,
        requestedQuantity: requestedResource.quantity,
        availableQuantity: 0,
        alreadyAllocatedQuantity: 0,
        conflictingBookingIds: [],
      });
      continue;
    }

    const allocations = overlappingBlockingBookings
      .flatMap((booking) =>
        (booking.resources ?? [])
          .filter(
            (bookingResource) =>
              bookingResource.resourceId === requestedResource.resourceId
          )
          .map((bookingResource) => ({
            bookingId: booking.id,
            quantity: bookingResource.quantity,
          }))
      );

    const alreadyAllocatedQuantity = allocations.reduce(
      (total, allocation) => total + allocation.quantity,
      0
    );
    const availableQuantity = Math.max(
      resource.quantity - alreadyAllocatedQuantity,
      0
    );

    if (alreadyAllocatedQuantity + requestedResource.quantity > resource.quantity) {
      conflicts.push({
        type: "RESOURCE_CONFLICT",
        message: `${resource.name ?? "Resource"} is over-allocated for this time range.`,
        resourceId: requestedResource.resourceId,
        requestedQuantity: requestedResource.quantity,
        availableQuantity,
        alreadyAllocatedQuantity,
        conflictingBookingIds: Array.from(
          new Set(allocations.map((allocation) => allocation.bookingId))
        ),
      });
    }
  }

  return resultFromConflicts(conflicts);
}

export async function checkBookingConflicts(
  input: BookingConflictCheckInput,
  prisma?: PrismaClient
): Promise<BookingConflictResult> {
  const prismaClient = prisma ?? (await import("@/lib/db")).db;

  if (!isValidBookingRange(input.startAt, input.endAt)) {
    return resultFromConflicts([
      {
        type: "INVALID_TIME_RANGE",
        message: "Booking start time must be earlier than end time.",
      },
    ]);
  }

  const requestedResources = normalizeRequestedResources(input.resources);
  const conflicts: BookingConflict[] = [];

  const bookingWhere = {
    tenantId: input.tenantId,
    status: { in: [...BLOCKING_BOOKING_STATUSES] },
    startAt: { lt: input.endAt },
    endAt: { gt: input.startAt },
    ...(input.bookingIdToExclude
      ? { id: { not: input.bookingIdToExclude } }
      : {}),
  };

  const spaceConflicts = await prismaClient.booking.findMany({
    where: {
      ...bookingWhere,
      spaceId: input.spaceId,
    },
    select: {
      id: true,
      startAt: true,
      endAt: true,
    },
  });

  for (const booking of spaceConflicts) {
    conflicts.push({
      type: "SPACE_CONFLICT",
      message: "Selected space is already booked for this time range.",
      spaceId: input.spaceId,
      conflictingBookingId: booking.id,
      conflictingStartAt: booking.startAt,
      conflictingEndAt: booking.endAt,
    });
  }

  if (requestedResources.length === 0) {
    return resultFromConflicts(conflicts);
  }

  const resources = await prismaClient.resource.findMany({
    where: {
      tenantId: input.tenantId,
      id: { in: requestedResources.map((resource) => resource.resourceId) },
    },
    select: {
      id: true,
      name: true,
      quantity: true,
      isActive: true,
    },
  });
  const resourceById = new Map(resources.map((resource) => [resource.id, resource]));

  for (const requestedResource of requestedResources) {
    const resource = resourceById.get(requestedResource.resourceId);

    if (!resource || !resource.isActive) {
      conflicts.push({
        type: "RESOURCE_CONFLICT",
        message: "Requested resource does not exist or is inactive.",
        resourceId: requestedResource.resourceId,
        requestedQuantity: requestedResource.quantity,
        availableQuantity: 0,
        alreadyAllocatedQuantity: 0,
        conflictingBookingIds: [],
      });
      continue;
    }

    const allocations = await prismaClient.bookingResource.findMany({
      where: {
        tenantId: input.tenantId,
        resourceId: requestedResource.resourceId,
        booking: bookingWhere,
      },
      select: {
        quantity: true,
        bookingId: true,
      },
    });

    const alreadyAllocatedQuantity = allocations.reduce(
      (total, allocation) => total + allocation.quantity,
      0
    );
    const availableQuantity = Math.max(
      resource.quantity - alreadyAllocatedQuantity,
      0
    );

    if (alreadyAllocatedQuantity + requestedResource.quantity > resource.quantity) {
      conflicts.push({
        type: "RESOURCE_CONFLICT",
        message: `${resource.name} is over-allocated for this time range.`,
        resourceId: requestedResource.resourceId,
        requestedQuantity: requestedResource.quantity,
        availableQuantity,
        alreadyAllocatedQuantity,
        conflictingBookingIds: Array.from(
          new Set(allocations.map((allocation) => allocation.bookingId))
        ),
      });
    }
  }

  return resultFromConflicts(conflicts);
}
