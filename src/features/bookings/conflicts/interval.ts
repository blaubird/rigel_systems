export function intervalsOverlap(
  existingStart: Date,
  existingEnd: Date,
  newStart: Date,
  newEnd: Date
) {
  return existingStart < newEnd && existingEnd > newStart;
}

export function isValidBookingRange(startAt: Date, endAt: Date) {
  return startAt < endAt;
}
