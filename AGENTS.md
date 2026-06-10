<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes. Read the relevant guide in `node_modules/next/dist/docs/` before changing Next.js APIs or conventions. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# StudioOps Agent Notes

StudioOps MVP is a lead-to-booking command center for small studios, not a generic CRM. Keep the scope narrow and operational.

## Stack

Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, Prisma, PostgreSQL, Zod, Vitest, ESLint, and Prettier.

## Folder Conventions

- `src/app` contains routes, layouts, and global styles.
- `src/components/ui` contains shadcn/ui source components.
- `src/components/layout` and `src/components/shared` are for reusable app-level components.
- `src/features/*` owns feature-specific UI, schemas, and helpers.
- `src/server/actions` and `src/server/queries` are for server-side mutations and reads.
- `src/lib` contains typed utilities, Prisma access, demo tenant helpers, and validations.
- `docs` contains product and implementation context for future agents.

## Rules

- Do not overbuild or add enterprise CRM, marketplace, billing, or real messaging integrations in v0.1.
- Keep files small, readable, and focused.
- Prefer typed utilities and Zod schemas for inputs and business rules.
- All business logic must be tenant-scoped.
- Booking conflict logic must be tested before it becomes product behavior.
- Use the local demo tenant bypass until real auth is intentionally added.
- Run validation after changes.

## Validation

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```
