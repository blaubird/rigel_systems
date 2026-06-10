# Decisions

## Initial Technical Decisions

- Use Next.js App Router for the application shell.
- Use React and TypeScript strict mode.
- Use Tailwind CSS and shadcn/ui for UI primitives.
- Use Prisma with PostgreSQL for persistence.
- Use Zod for validation.
- Use Vitest for unit tests.
- Use npm because the scaffold and lockfile are npm-based.
- Keep Prisma 7.8.0 and its `prisma.config.ts` datasource pattern instead of downgrading Prisma.
- Use `@prisma/adapter-pg` with `pg` for Prisma Client direct PostgreSQL connections.
- Use Docker Compose PostgreSQL for local development.
- Use local-only database defaults: database `studioops_mvp`, user `postgres`, password `postgres`.

## Initial Product Decisions

- Use a local demo tenant bypass for development.
- Keep the dashboard desktop-first for v0.1 operators.
- Keep all business logic tenant-scoped.
- Do not add real WhatsApp, Instagram, SMS, or email integrations in v0.1.
- Do not add Stripe, subscriptions, or billing in v0.1.
- Keep booking conflict logic as a tested core module before building deep UI around it.

## Task 02 Decisions

- Seed data is idempotent for the demo tenant by upserting tenant/user and refreshing demo operational rows.
- Booking statuses remain separate from lead statuses.
- `BookingResource` carries resource quantity and price so Task 03 can test resource-aware conflict checks.
- Cancelled bookings are represented in seed data and should be ignored by future conflict checks.

## Task 02.5 Decisions

- Local development starts PostgreSQL with `docker compose up -d postgres`.
- Prisma 7 seed is run explicitly through `prisma db seed`.
- `db:verify-seed` is the control check for the live demo tenant and seeded record counts.
- UI work remains out of scope for database setup and seed verification.

## Task 03 Decisions

- v0.1 conflict checks are application-level domain logic first; database-level exclusion constraints can be considered later.
- Only `PENDING_DEPOSIT` and `CONFIRMED` bookings block availability in v0.1.
- Draft, cancelled, no-show, and completed bookings do not block availability.
- Resource availability is quantity-based across overlapping blocking bookings.
- Booking edits must pass `bookingIdToExclude` so a booking does not conflict with itself.

## Task 04 Decisions

- Future UI components should use typed server queries/actions instead of importing Prisma directly.
- Mutations return `ActionResult<T>` so expected validation and conflict failures do not become user-facing thrown errors.
- Local development continues to use the demo tenant bypass; real authentication remains out of scope.
- Booking create/update actions run conflict checks before writing blocking bookings.
