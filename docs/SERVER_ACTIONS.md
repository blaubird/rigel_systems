# Server Actions and Queries

The server-side app API lives in `src/server`. Future UI work should import from this layer instead of importing Prisma directly.

## Queries

- `getDemoTenant`, `getDemoTenantId`
- `listLeads`, `getLeadById`, `listPipelineStages`
- `listContacts`, `getContactById`, `getContactTimeline`
- `listBookings`, `getBookingById`, `getBookingDetail`
- `listActiveSpaces`
- `listSpaces`
- `listActiveResources`
- `listResources`
- `listActivePackages`
- `listPackages`
- `listActiveAddOns`
- `listAddOns`
- `listMessageTemplates`
- `listAllMessageTemplates`
- `getDashboardSummary`, `getDashboardAttentionItems`
- `getPilotConfigurationStatus`

All queries are scoped to the local demo tenant until real authentication is added.

## Actions

Actions return:

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]>; code?: string };
```

Available actions:

- `createLead`, `updateLead`, `updateLeadStatus`, `deleteLead`
- `createContact`, `updateContact`
- `createSpace`, `updateSpace`
- `createResource`, `updateResource`
- `createPackage`, `updatePackage`
- `createAddOn`, `updateAddOn`
- `createMessageTemplate`, `updateMessageTemplate`, `toggleMessageTemplateActive`
- `updateTenantSettings`
- `previewContactsImport`, `importContactsFromCsvText`
- `previewLeadsImport`, `importLeadsFromCsvText`
- `createBooking`, `updateBooking`, `cancelBooking`, `markBookingCompleted`, `markBookingNoShow`, `updateBookingStatus`, `updateBookingDepositStatus`
- `convertLeadToBookingDraft`
- `createNote`

## Booking Conflicts

`createBooking`, `updateBooking`, and `updateBookingStatus` run the conflict engine when the resulting booking status blocks availability:

- `PENDING_DEPOSIT`
- `CONFIRMED`

Draft bookings do not block availability in v0.1. Update flows pass `bookingIdToExclude` so a booking can be edited without conflicting with itself. Conflict action errors include individual conflict messages separated for the UI banner.

## Validation

Mutation inputs are validated with Zod schemas in `src/server/validation`. Expected validation and conflict failures return `{ ok: false }` results instead of throwing user-facing errors.

## Verification

Use the live database verification script:

```bash
npm run db:verify-actions
npm run db:verify-pilot-config
```

The action verifier checks lead mutations, booking conflict rejection, draft booking creation, edit exclusion behavior, and dashboard summary shape against the seeded demo tenant. The pilot configuration verifier checks catalog/template/settings import readiness and cleans up temporary records.
