# Data Model

Task 02 implemented the first real StudioOps MVP Prisma schema. The model is tenant-scoped and ready for future CRUD, lead board, booking calendar, dashboard, and conflict-engine work.

## Implemented Entities

- `Tenant`: studio/workspace boundary.
- `User`: tenant user with a simple string role.
- `Contact`: client/prospect profile with optional email, phone, social handle, tags, and notes.
- `PipelineStage`: tenant-specific lead stages mapped to lead statuses.
- `Lead`: inquiry/opportunity with source, status, optional contact, optional stage, requested time window, budget, next action, and lost reason.
- `Space`: bookable room or studio space with capacity and hourly price.
- `Resource`: constrained equipment, kit, staff member, or other resource with type, quantity, and price.
- `Package`: reusable offer with duration, base price, and optional default space.
- `AddOn`: optional booking extra with optional linked resource.
- `Booking`: scheduled session with one required space, optional lead/contact/package, deposit state, status, prices, and timestamps.
- `BookingResource`: resources reserved by a booking, including quantity and price.
- `BookingAddOn`: add-ons selected for a booking, including quantity and price.
- `Note`: tenant-scoped note linked to contact, lead, or booking.
- `Activity`: tenant-scoped timeline event linked to contact, lead, or booking.
- `MessageTemplate`: reusable tenant-scoped message body by template type.

## Implemented Enums

- `LeadSource`
- `LeadStatus`
- `LostReason`
- `ResourceType`
- `DepositStatus`
- `BookingStatus`
- `TemplateType`
- `ActivityType`

## Conflict Engine Support

Bookings store `startAt`, `endAt`, `status`, `spaceId`, and many reserved resources through `BookingResource`. Resources also carry `quantity`, so Task 03 can compare overlapping active bookings against available resource quantity and ignore statuses such as `CANCELLED`, `COMPLETED`, and `NO_SHOW`.

## Seed Data

`prisma/seed.ts` creates one repeatable demo tenant, `demo-studio`, with realistic stages, spaces, resources, packages, add-ons, contacts, leads, bookings, notes, activities, and message templates. The seed refreshes demo operational rows for that tenant to avoid duplicates on repeated runs.
