# Pilot Configuration

Task 07 makes the demo tenant configurable enough for a real pilot studio without editing seed files manually.

## Screens

- `/settings`: update the studio name and tenant slug, and review the pilot readiness checklist.
- `/import`: paste CSV-style contacts or leads, preview row validity, and import valid rows.
- `/catalog`: create and update spaces, resources, packages, and add-ons.
- `/templates`: create, update, activate, deactivate, and copy message templates.

## Contact Import Format

```csv
name,email,phone,socialHandle,tags,notes
Anna Martin,anna@example.com,+33123456789,@anna.photo,vip;creator,Interested in podcast setup
```

Contact imports skip obvious duplicates by email or phone. Tags are separated with semicolons.

## Lead Import Format

```csv
name,email,phone,socialHandle,source,status,requestedService,notes,nextActionAt
Mila Studio,mila@example.com,+33111111111,@mila.studio,INSTAGRAM,NEW,Photo shoot,Asked about Saturday,2026-06-12
```

Lead `source` and `status` values must match the Prisma enums. `nextActionAt` can be omitted.

## Pilot Checklist

The settings checklist verifies:

- At least 1 active space exists.
- At least 1 active resource exists.
- At least 1 active package exists.
- At least 3 active message templates exist.
- At least 1 lead or contact exists.
- The conflict verification command exists and is documented.

## Verification

Run the Task 07 verifier against a live local database:

```bash
npm run db:verify-pilot-config
```

It checks demo tenant existence, usable catalog/template counts, catalog create/update actions, template create/update/toggle actions, contact import duplicate handling, lead import, and cleanup of temporary verifier records.
