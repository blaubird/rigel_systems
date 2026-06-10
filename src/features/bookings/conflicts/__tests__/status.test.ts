import { BookingStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  BLOCKING_BOOKING_STATUSES,
  isBlockingBookingStatus,
} from "../status";

describe("blocking booking statuses", () => {
  it("includes the v0.1 blocking statuses", () => {
    expect(BLOCKING_BOOKING_STATUSES).toEqual([
      BookingStatus.PENDING_DEPOSIT,
      BookingStatus.CONFIRMED,
    ]);
  });

  it("returns true for pending deposit and confirmed bookings", () => {
    expect(isBlockingBookingStatus(BookingStatus.PENDING_DEPOSIT)).toBe(true);
    expect(isBlockingBookingStatus(BookingStatus.CONFIRMED)).toBe(true);
  });

  it("returns false for non-blocking statuses", () => {
    expect(isBlockingBookingStatus(BookingStatus.DRAFT)).toBe(false);
    expect(isBlockingBookingStatus(BookingStatus.CANCELLED)).toBe(false);
    expect(isBlockingBookingStatus(BookingStatus.COMPLETED)).toBe(false);
    expect(isBlockingBookingStatus(BookingStatus.NO_SHOW)).toBe(false);
  });
});
