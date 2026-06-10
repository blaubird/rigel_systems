# StudioOps MVP

StudioOps MVP is a lead-to-booking command center for small studios and local service businesses. The first vertical is photo studios, podcast studios, content studios, event rooms, and creative rental spaces.

The product is not a generic enterprise CRM. It is focused on the operational path from inquiry to repeat booking, with resource-aware scheduling as the core differentiator.

## Stack

- Next.js App Router
- React
- TypeScript strict mode
- Tailwind CSS
- shadcn/ui
- Prisma ORM
- PostgreSQL
- Zod
- Vitest
- ESLint and Prettier

## Local Setup

```bash
npm install
cp .env.example .env
npm run db:up
npm run prisma:generate
npm run prisma:migrate
npm run db:seed
npm run db:verify-seed
npm run dev
```

Open `http://localhost:3000` after the dev server starts.

Inspect the local database with:

```bash
npm run db:studio
```

## Reset Demo Data

Use this before or after a demo when you want the seeded `demo-studio` tenant back in a clean state:

```bash
npm run db:up
npm run prisma:generate
npx prisma validate
npm run db:seed
npm run db:verify-seed
npm run db:verify-conflicts
npm run db:verify-actions
npm run ui:verify-routes
```

After reset, `db:verify-seed` should report 8 leads, 5 bookings, 3 spaces, 5 resources, and 7 message templates.

## Pilot Setup Flow

Use these internal routes after seeding:

- `/settings`: update the pilot studio name/slug and check readiness.
- `/catalog`: create or update spaces, resources, packages, and add-ons.
- `/templates`: create, update, activate, deactivate, and copy message templates.
- `/import`: paste CSV-style contacts and leads.

Contact import:

```csv
name,email,phone,socialHandle,tags,notes
Anna Martin,anna@example.com,+33123456789,@anna.photo,vip;creator,Interested in podcast setup
```

Lead import:

```csv
name,email,phone,socialHandle,source,status,requestedService,notes,nextActionAt
Mila Studio,mila@example.com,+33111111111,@mila.studio,INSTAGRAM,NEW,Photo shoot,Asked about Saturday,2026-06-12
```

Verify pilot configuration with:

```bash
npm run db:verify-pilot-config
npm run pilot:verify
```

## Environment Variables

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/studioops_mvp?schema=public"
NEXT_PUBLIC_APP_NAME="StudioOps MVP"
DEMO_TENANT_SLUG="demo-studio"
```

Do not commit a real `.env` file.

## Development Commands

```bash
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
npm run db:up
npm run db:down
npm run db:logs
npm run db:reset
npm run db:seed
npm run db:verify-seed
npm run db:verify-conflicts
npm run db:verify-actions
npm run db:verify-pilot-config
npm run pilot:verify
npm run ui:verify-routes
npm run db:studio
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

## Current MVP Phase

Task 08: pilot readiness QA and bug bash. The app has schema, seed data, conflict engine, server actions/queries, minimal internal screens, dashboard attention items, lead/booking detail workflows, notes, copy-ready templates, pilot configuration, pasted CSV imports, and server-side pilot readiness verification.

## Next Task List

1. Leads Board
2. Booking Calendar
3. Booking Detail Drawer
