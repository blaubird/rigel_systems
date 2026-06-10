import type { TemplateType } from "@prisma/client";

import { db } from "@/lib/db";

import { getDemoTenantId } from "./tenant";

export async function listMessageTemplates(type?: TemplateType) {
  const tenantId = await getDemoTenantId();

  return db.messageTemplate.findMany({
    where: { tenantId, type, isActive: true },
    orderBy: { name: "asc" },
  });
}

export async function listAllMessageTemplates(type?: TemplateType) {
  const tenantId = await getDemoTenantId();

  return db.messageTemplate.findMany({
    where: { tenantId, type },
    orderBy: [{ isActive: "desc" }, { type: "asc" }, { name: "asc" }],
  });
}
