# Pilot QA

Task 08 verifies that StudioOps MVP is ready for a 1-2 week small-studio pilot without adding new product scope.

## Readiness Checklist

- Demo tenant exists and seeded counts are sane.
- Pilot configuration checklist passes.
- Tenant settings can be updated and restored.
- Catalog records can be created, updated, and deactivated.
- Message templates can be created, updated, toggled active/inactive, and copied in the UI.
- Contact and lead CSV imports accept valid rows and report invalid rows.
- Duplicate contact imports are skipped by email or phone.
- Lead workflow supports create, status update, note, and draft booking conversion.
- Booking workflow supports manual creation, conflict blocking, back-to-back allowance, deposit updates, status updates, notes, and detail queries.
- Dashboard summary and attention items load.
- Temporary verifier data is cleaned up.

## `npm run pilot:verify`

The pilot verifier runs a server-side end-to-end workflow using the existing server actions and queries. It exits with code 1 if a critical check fails and prints a JSON summary.

It checks:

- Demo tenant and seed counts.
- Pilot checklist readiness.
- Tenant settings update and restore.
- Catalog create/update/deactivate for a temporary space, resource, package, and add-on.
- Template create/update/toggle.
- Contact import valid rows, invalid rows, and duplicate handling.
- Lead import valid rows and invalid rows.
- Manual lead creation, status update, note creation, and lead-to-draft conversion.
- Draft booking detail lookup.
- Manual non-conflicting booking creation.
- Blocking confirmed booking conflicts.
- Back-to-back bookings.
- Resource quantity conflicts.
- Cancelled booking availability behavior.
- Booking deposit and status changes.
- Booking notes.
- Dashboard summary and attention data.

## Known Limitations

- No real authentication; all workflows use the local demo tenant.
- No real payment, billing, messaging, email, WhatsApp, or Instagram integrations.
- Import is intentionally simple pasted CSV-style text, not a full mapping interface.
- Route QA is HTTP-level verification. It checks rendered route content through a temporary local dev server, not full browser interaction.
- Booking calendar and polished board/detail drawer experiences remain future tasks.

## Demo Reset

Use this before pilot QA when you want a clean seeded tenant:

```bash
npm run db:up
npm run prisma:generate
npx prisma validate
npm run db:seed
npm run db:verify-seed
npm run db:verify-conflicts
npm run db:verify-actions
npm run db:verify-pilot-config
```

## Final Local Pilot Check

Run:

```bash
npm run prisma:generate
npx prisma validate
npm run db:seed
npm run db:verify-seed
npm run db:verify-conflicts
npm run db:verify-actions
npm run db:verify-pilot-config
npm run pilot:verify
npm run typecheck
npm run lint
npm run test
npm run build
npm run ui:verify-routes
```
