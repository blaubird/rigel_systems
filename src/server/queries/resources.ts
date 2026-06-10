import { db } from "@/lib/db";

import { getDemoTenantId } from "./tenant";

export async function listActiveResources() {
  const tenantId = await getDemoTenantId();

  return db.resource.findMany({
    where: { tenantId, isActive: true },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });
}

export async function listResources() {
  const tenantId = await getDemoTenantId();

  return db.resource.findMany({
    where: { tenantId },
    orderBy: [{ isActive: "desc" }, { type: "asc" }, { name: "asc" }],
  });
}
