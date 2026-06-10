import { db } from "@/lib/db";

import { getDemoTenantId } from "./tenant";

export async function listActivePackages() {
  const tenantId = await getDemoTenantId();

  return db.package.findMany({
    where: { tenantId, isActive: true },
    include: { defaultSpace: true },
    orderBy: { name: "asc" },
  });
}

export async function listPackages() {
  const tenantId = await getDemoTenantId();

  return db.package.findMany({
    where: { tenantId },
    include: { defaultSpace: true },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });
}
