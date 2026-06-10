import { db } from "@/lib/db";

import { getDemoTenantId } from "./tenant";

export async function listActiveAddOns() {
  const tenantId = await getDemoTenantId();

  return db.addOn.findMany({
    where: { tenantId, isActive: true },
    include: { linkedResource: true },
    orderBy: { name: "asc" },
  });
}

export async function listAddOns() {
  const tenantId = await getDemoTenantId();

  return db.addOn.findMany({
    where: { tenantId },
    include: { linkedResource: true },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });
}
