export const LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUOTED",
  "BOOKING_PENDING",
  "BOOKED",
  "LOST",
] as const;

export const BOOKING_STATUSES = [
  "DRAFT",
  "PENDING_DEPOSIT",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;

export const ACTIVE_BOOKING_STATUSES_FOR_CONFLICTS = [
  "PENDING_DEPOSIT",
  "CONFIRMED",
] as const;
