import { db } from "@/lib/db";
import { DEMO_TENANT_SLUG } from "@/lib/demo-tenant";

export async function getDemoTenant() {
  const tenantBySlug = await db.tenant.findUnique({
    where: { slug: DEMO_TENANT_SLUG },
  });

  if (tenantBySlug) {
    return tenantBySlug;
  }

  const fallbackTenant = await db.tenant.findFirst({
    orderBy: { createdAt: "asc" },
  });

  if (!fallbackTenant) {
    throw new Error(`Demo tenant not found: ${DEMO_TENANT_SLUG}`);
  }

  return fallbackTenant;
}

export async function getDemoTenantId() {
  const tenant = await getDemoTenant();
  return tenant.id;
}
