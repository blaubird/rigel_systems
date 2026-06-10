# Conflict Engine

The StudioOps v0.1 conflict engine lives in `src/features/bookings/conflicts`.

## Time Overlap

Bookings overlap when:

```ts
existing.startAt < newEnd && existing.endAt > newStart
```

Back-to-back bookings are allowed. A booking ending at `11:00` does not conflict with a booking starting at `11:00`.

## Blocking Statuses

Only these booking statuses block availability in v0.1:

- `PENDING_DEPOSIT`
- `CONFIRMED`

These statuses are ignored for availability:

- `DRAFT`
- `CANCELLED`
- `COMPLETED`
- `NO_SHOW`

## Space Conflicts

A space conflict exists when another blocking booking in the same tenant uses the same `spaceId` during an overlapping time range.

## Resource Conflicts

Resources are quantity-based. For each requested resource, the engine sums allocations from overlapping blocking bookings in the same tenant:

```ts
alreadyAllocatedQuantity + requestedQuantity > resource.quantity
```

If that expression is true, the resource is over-allocated and the engine returns a `RESOURCE_CONFLICT`.

Missing or inactive resources also return a resource conflict so future booking flows can block invalid submissions.

## Editing Bookings

When editing an existing booking, pass `bookingIdToExclude`. The engine excludes that booking from both space and resource checks so it does not conflict with itself.

## Future Transaction Note

Future server actions should run the conflict check and booking write inside a transaction. Task 03 does not implement a full create-booking workflow or concurrency system.
