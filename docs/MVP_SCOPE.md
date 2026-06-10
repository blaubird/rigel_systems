# MVP Scope

## v0.1 Modules

- Leads
- Clients
- Spaces
- Resources
- Packages and add-ons
- Bookings
- Conflict engine
- Message templates
- Dashboard

## v0.1 Behavior

- Use a local demo tenant bypass for development.
- Keep all business logic tenant-scoped.
- Model bookings around spaces and constrained resources.
- Test the conflict engine before exposing it as product behavior.
- Keep messaging templates local until real integrations are intentionally added.

## Non-Goals

- Generic enterprise CRM features
- Public marketplace discovery or listings
- Stripe or subscription billing
- Real WhatsApp, Instagram, SMS, or email APIs
- Complex auth, teams, roles, or permissions
- Full analytics suite
- Multi-vertical customization
- Heavy animations or visual effects
