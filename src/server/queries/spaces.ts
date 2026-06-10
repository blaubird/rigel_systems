import { db } from "@/lib/db";

import { getDemoTenantId } from "./tenant";

export async function listActiveSpaces() {
  const tenantId = await getDemoTenantId();

  return db.space.findMany({
    where: { tenantId, isActive: true },
    orderBy: { name: "asc" },
  });
}

export async function listSpaces() {
  const tenantId = await getDemoTenantId();

  return db.space.findMany({
    where: { tenantId },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });
}
