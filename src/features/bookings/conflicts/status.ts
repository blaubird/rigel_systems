import { BookingStatus } from "@prisma/client";

export const BLOCKING_BOOKING_STATUSES = [
  BookingStatus.PENDING_DEPOSIT,
  BookingStatus.CONFIRMED,
] as const;

const BLOCKING_BOOKING_STATUS_SET = new Set<BookingStatus>(
  BLOCKING_BOOKING_STATUSES
);

export function isBlockingBookingStatus(status: BookingStatus) {
  return BLOCKING_BOOKING_STATUS_SET.has(status);
}
