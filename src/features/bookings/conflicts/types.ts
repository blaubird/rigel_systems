import type { BookingStatus } from "@prisma/client";

export type BookingConflictCheckInput = {
  tenantId: string;
  bookingIdToExclude?: string;
  spaceId: string;
  startAt: Date;
  endAt: Date;
  resources?: Array<{
    resourceId: string;
    quantity: number;
  }>;
};

export type BookingConflictResult = {
  hasConflicts: boolean;
  conflicts: BookingConflict[];
};

export type BookingConflict =
  | {
      type: "SPACE_CONFLICT";
      message: string;
      spaceId: string;
      conflictingBookingId: string;
      conflictingStartAt: Date;
      conflictingEndAt: Date;
    }
  | {
      type: "RESOURCE_CONFLICT";
      message: string;
      resourceId: string;
      requestedQuantity: number;
      availableQuantity: number;
      alreadyAllocatedQuantity: number;
      conflictingBookingIds: string[];
    }
  | {
      type: "INVALID_TIME_RANGE";
      message: string;
    };

export type ConflictResourceSnapshot = {
  id: string;
  name?: string;
  quantity: number;
  isActive: boolean;
};

export type ConflictBookingResourceSnapshot = {
  resourceId: string;
  quantity: number;
};

export type ConflictBookingSnapshot = {
  id: string;
  tenantId: string;
  spaceId: string;
  status: BookingStatus;
  startAt: Date;
  endAt: Date;
  resources?: ConflictBookingResourceSnapshot[];
};
