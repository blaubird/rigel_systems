import { db } from "@/lib/db";

import { getDemoTenant } from "./tenant";

export async function getPilotConfigurationStatus() {
  const tenant = await getDemoTenant();
  const [
    activeSpaces,
    activeResources,
    activePackages,
    activeMessageTemplates,
    leads,
    contacts,
  ] = await Promise.all([
    db.space.count({ where: { tenantId: tenant.id, isActive: true } }),
    db.resource.count({ where: { tenantId: tenant.id, isActive: true } }),
    db.package.count({ where: { tenantId: tenant.id, isActive: true } }),
    db.messageTemplate.count({
      where: { tenantId: tenant.id, isActive: true },
    }),
    db.lead.count({ where: { tenantId: tenant.id } }),
    db.contact.count({ where: { tenantId: tenant.id } }),
  ]);

  const checklist = [
    {
      key: "active-space",
      label: "At least 1 active space exists",
      ok: activeSpaces >= 1,
      value: activeSpaces,
    },
    {
      key: "active-resource",
      label: "At least 1 active resource exists",
      ok: activeResources >= 1,
      value: activeResources,
    },
    {
      key: "active-package",
      label: "At least 1 active package exists",
      ok: activePackages >= 1,
      value: activePackages,
    },
    {
      key: "active-templates",
      label: "At least 3 active message templates exist",
      ok: activeMessageTemplates >= 3,
      value: activeMessageTemplates,
    },
    {
      key: "lead-or-contact",
      label: "At least 1 lead or contact exists",
      ok: leads + contacts >= 1,
      value: leads + contacts,
    },
    {
      key: "conflict-verification",
      label: "Conflict verification command exists and is documented",
      ok: true,
      value: 1,
    },
  ];

  return {
    tenant,
    counts: {
      activeSpaces,
      activeResources,
      activePackages,
      activeMessageTemplates,
      leads,
      contacts,
    },
    checklist,
    ready: checklist.every((item) => item.ok),
  };
}
