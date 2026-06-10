# Repository Hygiene

## Real Project Root

The real StudioOps MVP project root is:

```text
C:\Users\korit\OneDrive\Documents\RIGEL_SYSTEMS\studioops-mvp
```

Future Codex sessions, terminal commands, validation, commits, and deployment work should run from that folder.

## Outer Repository Caveat

The parent folder also contains an empty Git repository:

```text
C:\Users\korit\OneDrive\Documents\RIGEL_SYSTEMS
```

It currently sees `studioops-mvp/` as an untracked nested project. Do not delete either `.git` folder automatically. Treat the nested `studioops-mvp` repository as the source of truth unless the user explicitly decides to consolidate the Git layout later.

## Baseline Validation

Use this command set before Task 08 or before creating a release checkpoint:

```bash
npm run prisma:generate
npx prisma validate
npm run db:seed
npm run db:verify-seed
npm run db:verify-conflicts
npm run db:verify-actions
npm run db:verify-pilot-config
npm run typecheck
npm run lint
npm run test
npm run build
npm run ui:verify-routes
```

If Docker is unavailable but the local database is reachable and the DB verification scripts pass, document that in the task handoff.

## Baseline Commit Status

Task 07.5 created the first baseline commit in the nested project repo:

```bash
git log -1 --oneline
```
