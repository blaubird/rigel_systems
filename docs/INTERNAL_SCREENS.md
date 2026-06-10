# Internal Screens

Task 05 added minimal internal screens. Task 06 added pilot workflow polish without a visual redesign. Task 07 added pilot configuration and pasted CSV imports. These are operational screens for testing the seeded StudioOps workflow, not final UI polish.

## Routes

- `/`: lightweight module overview and current MVP status.
- `/dashboard`: shows summary metrics plus attention panels for new leads, due follow-ups, upcoming bookings, unpaid requested deposits, and today's bookings.
- `/leads`: lists seeded leads, creates leads, updates lead status/lost reason, shows selected lead detail, adds lead notes, shows relevant templates, and converts leads to draft bookings with a link to the created booking.
- `/clients`: lists contacts, creates contacts, and shows a simple selected contact detail area.
- `/bookings`: lists bookings, creates bookings through conflict-aware server actions, shows readable conflict errors, shows selected booking detail, adds booking notes, updates booking status, and updates deposit status.
- `/catalog`: creates and updates spaces, resources, packages, and add-ons.
- `/templates`: creates, updates, activates/deactivates, groups, and copies message templates.
- `/import`: previews and imports pasted CSV-style contacts and leads.
- `/settings`: updates demo tenant settings and shows the pilot readiness checklist.

## Pilot Workflow Notes

- Lead detail is selected with `/leads?lead=<id>`.
- Booking detail is selected with `/bookings?booking=<id>`.
- Lead-to-booking conversion returns to the lead detail and includes a link to the created draft booking.
- Booking status updates use the server action layer and run the conflict engine when moving into blocking statuses.
- Conflict errors are rendered as a short heading plus individual conflict messages.
- Template use is copy-to-clipboard only; no messaging provider is connected.
- Contact imports skip obvious duplicates by email or phone.
- Pilot configuration is still scoped to the local demo tenant until real auth exists.

## Data Access Rule

UI routes use `src/server/queries` and `src/server/actions`. They should not import Prisma or call the database directly.

## Verification

Run the app locally and verify the route content:

```bash
npm run ui:verify-routes
```

The booking screen also includes a conflict smoke action that attempts to create an overlapping confirmed booking and surfaces the server action error.

Task 07 behavior is covered by:

```bash
npm run db:verify-pilot-config
```

Task 08 route QA covers `/`, `/dashboard`, `/leads`, `/clients`, `/bookings`, `/catalog`, `/templates`, `/settings`, `/import`, plus seeded lead and booking detail URLs:

```bash
npm run ui:verify-routes
```
