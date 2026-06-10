import { BookingStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { evaluateBookingConflictsFromSnapshot } from "../check-booking-conflicts";
import type {
  BookingConflictCheckInput,
  ConflictBookingSnapshot,
  ConflictResourceSnapshot,
} from "../types";

const at = (hour: number, minute = 0) =>
  new Date(Date.UTC(2026, 5, 9, hour, minute));

const resources: ConflictResourceSnapshot[] = [
  {
    id: "camera",
    name: "Sony Camera Kit",
    quantity: 1,
    isActive: true,
  },
  {
    id: "lights",
    name: "LED Light Kit",
    quantity: 2,
    isActive: true,
  },
  {
    id: "inactive",
    name: "Archived Kit",
    quantity: 1,
    isActive: false,
  },
];

function check(
  input: Partial<BookingConflictCheckInput>,
  existingBookings: ConflictBookingSnapshot[] = []
) {
  return evaluateBookingConflictsFromSnapshot({
    input: {
      tenantId: "tenant-a",
      spaceId: "photo-room",
      startAt: at(10),
      endAt: at(11),
      resources: [],
      ...input,
    },
    existingBookings,
    resources,
  });
}

describe("pure booking conflict evaluation", () => {
  it("returns an invalid time range conflict", () => {
    const result = check({ startAt: at(10), endAt: at(10) });

    expect(result.hasConflicts).toBe(true);
    expect(result.conflicts[0]?.type).toBe("INVALID_TIME_RANGE");
  });

  it("detects overlapping same-space bookings", () => {
    const result = check({}, [
      {
        id: "booking-1",
        tenantId: "tenant-a",
        spaceId: "photo-room",
        status: BookingStatus.CONFIRMED,
        startAt: at(9),
        endAt: at(10, 30),
      },
    ]);

    expect(result.conflicts).toEqual([
      expect.objectContaining({
        type: "SPACE_CONFLICT",
        conflictingBookingId: "booking-1",
      }),
    ]);
  });

  it("allows different spaces with no shared resources", () => {
    const result = check({}, [
      {
        id: "booking-1",
        tenantId: "tenant-a",
        spaceId: "podcast-room",
        status: BookingStatus.CONFIRMED,
        startAt: at(9),
        endAt: at(10, 30),
      },
    ]);

    expect(result.hasConflicts).toBe(false);
  });

  it("detects overlapping shared single-resource bookings", () => {
    const result = check(
      {
        spaceId: "podcast-room",
        resources: [{ resourceId: "camera", quantity: 1 }],
      },
      [
        {
          id: "booking-1",
          tenantId: "tenant-a",
          spaceId: "photo-room",
          status: BookingStatus.CONFIRMED,
          startAt: at(9),
          endAt: at(10, 30),
          resources: [{ resourceId: "camera", quantity: 1 }],
        },
      ]
    );

    expect(result.conflicts).toEqual([
      expect.objectContaining({
        type: "RESOURCE_CONFLICT",
        resourceId: "camera",
        requestedQuantity: 1,
        availableQuantity: 0,
        alreadyAllocatedQuantity: 1,
        conflictingBookingIds: ["booking-1"],
      }),
    ]);
  });

  it("respects resource quantities", () => {
    const existingBookings: ConflictBookingSnapshot[] = [
      {
        id: "booking-1",
        tenantId: "tenant-a",
        spaceId: "photo-room",
        status: BookingStatus.CONFIRMED,
        startAt: at(9),
        endAt: at(10, 30),
        resources: [{ resourceId: "lights", quantity: 1 }],
      },
    ];

    const secondLight = check(
      {
        spaceId: "podcast-room",
        resources: [{ resourceId: "lights", quantity: 1 }],
      },
      existingBookings
    );
    const thirdLight = check(
      {
        spaceId: "podcast-room",
        resources: [{ resourceId: "lights", quantity: 2 }],
      },
      existingBookings
    );

    expect(secondLight.hasConflicts).toBe(false);
    expect(thirdLight.conflicts).toEqual([
      expect.objectContaining({
        type: "RESOURCE_CONFLICT",
        resourceId: "lights",
        availableQuantity: 1,
        alreadyAllocatedQuantity: 1,
      }),
    ]);
  });

  it("ignores cancelled, no-show, completed, and draft bookings", () => {
    const existingBookings: ConflictBookingSnapshot[] = [
      BookingStatus.CANCELLED,
      BookingStatus.NO_SHOW,
      BookingStatus.COMPLETED,
      BookingStatus.DRAFT,
    ].map((status, index) => ({
      id: `booking-${index}`,
      tenantId: "tenant-a",
      spaceId: "photo-room",
      status,
      startAt: at(9),
      endAt: at(12),
      resources: [{ resourceId: "camera", quantity: 1 }],
    }));

    const result = check(
      { resources: [{ resourceId: "camera", quantity: 1 }] },
      existingBookings
    );

    expect(result.hasConflicts).toBe(false);
  });

  it("excludes the booking being edited", () => {
    const result = check(
      {
        bookingIdToExclude: "booking-1",
        resources: [{ resourceId: "camera", quantity: 1 }],
      },
      [
        {
          id: "booking-1",
          tenantId: "tenant-a",
          spaceId: "photo-room",
          status: BookingStatus.CONFIRMED,
          startAt: at(9),
          endAt: at(12),
          resources: [{ resourceId: "camera", quantity: 1 }],
        },
      ]
    );

    expect(result.hasConflicts).toBe(false);
  });

  it("isolates tenants", () => {
    const result = check(
      { resources: [{ resourceId: "camera", quantity: 1 }] },
      [
        {
          id: "booking-1",
          tenantId: "tenant-b",
          spaceId: "photo-room",
          status: BookingStatus.CONFIRMED,
          startAt: at(9),
          endAt: at(12),
          resources: [{ resourceId: "camera", quantity: 1 }],
        },
      ]
    );

    expect(result.hasConflicts).toBe(false);
  });

  it("fails missing or inactive resources as resource conflicts", () => {
    const result = check({
      resources: [
        { resourceId: "missing", quantity: 1 },
        { resourceId: "inactive", quantity: 1 },
      ],
    });

    expect(result.conflicts).toEqual([
      expect.objectContaining({
        type: "RESOURCE_CONFLICT",
        resourceId: "missing",
      }),
      expect.objectContaining({
        type: "RESOURCE_CONFLICT",
        resourceId: "inactive",
      }),
    ]);
  });
});
