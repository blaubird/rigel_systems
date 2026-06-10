import { loadEnvFile } from "node:process";

import { DEMO_TENANT_SLUG } from "../src/lib/demo-tenant";
import { createPrismaClient } from "../src/lib/prisma-client";

try {
  loadEnvFile(".env");
} catch {
  // Environment variables may already be provided by the shell or Prisma CLI.
}

const prisma = createPrismaClient();

async function main() {
  const tenantCount = await prisma.tenant.count();
  const demoTenant = await prisma.tenant.findUnique({
    where: { slug: DEMO_TENANT_SLUG },
    select: { id: true, slug: true, name: true },
  });

  if (!demoTenant) {
    console.error(`Missing demo tenant: ${DEMO_TENANT_SLUG}`);
    process.exitCode = 1;
    return;
  }

  const [
    spaces,
    resources,
    packages,
    contacts,
    leads,
    bookings,
    messageTemplates,
  ] = await Promise.all([
    prisma.space.count({ where: { tenantId: demoTenant.id } }),
    prisma.resource.count({ where: { tenantId: demoTenant.id } }),
    prisma.package.count({ where: { tenantId: demoTenant.id } }),
    prisma.contact.count({ where: { tenantId: demoTenant.id } }),
    prisma.lead.count({ where: { tenantId: demoTenant.id } }),
    prisma.booking.count({ where: { tenantId: demoTenant.id } }),
    prisma.messageTemplate.count({ where: { tenantId: demoTenant.id } }),
  ]);

  const summary = {
    tenantCount,
    demoTenantSlug: demoTenant.slug,
    spaces,
    resources,
    packages,
    contacts,
    leads,
    bookings,
    messageTemplates,
  };

  console.log(JSON.stringify(summary, null, 2));

  const failures = [
    ["spaces", spaces, 3],
    ["resources", resources, 5],
    ["packages", packages, 4],
    ["contacts", contacts, 5],
    ["leads", leads, 8],
    ["bookings", bookings, 5],
    ["messageTemplates", messageTemplates, 7],
  ].filter(([, actual, expected]) => Number(actual) < Number(expected));

  if (failures.length > 0) {
    for (const [name, actual, expected] of failures) {
      console.error(`Expected at least ${expected} ${name}, found ${actual}.`);
    }
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
