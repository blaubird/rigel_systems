import { loadEnvFile } from "node:process";

import { ResourceType, TemplateType } from "@prisma/client";

import { db } from "../src/lib/db";
import {
  createAddOn,
  createMessageTemplate,
  createPackage,
  createResource,
  createSpace,
  toggleMessageTemplateActive,
  updateAddOn,
  updateMessageTemplate,
  updatePackage,
  updateResource,
  updateSpace,
} from "../src/server/actions";
import {
  importContactsFromCsvText,
  importLeadsFromCsvText,
  previewContactsImport,
  previewLeadsImport,
} from "../src/server/import";
import { getDemoTenant } from "../src/server/queries/tenant";

try {
  loadEnvFile(".env");
} catch {
  // Environment variables may already be provided by the shell or Prisma CLI.
}

function fail(message: string): never {
  console.error(message);
  process.exitCode = 1;
  throw new Error(message);
}

async function main() {
  const tenant = await getDemoTenant();
  const suffix = Date.now();
  const tempNames = {
    space: `Verify Space ${suffix}`,
    resource: `Verify Resource ${suffix}`,
    package: `Verify Package ${suffix}`,
    addOn: `Verify Add-on ${suffix}`,
    template: `Verify Template ${suffix}`,
    contact: `Verify Contact ${suffix}`,
    lead: `Verify Lead ${suffix}`,
  };
  const contactEmail = `verify-contact-${suffix}@example.com`;
  const leadEmail = `verify-lead-${suffix}@example.com`;
  const createdIds: {
    space?: string;
    resource?: string;
    package?: string;
    addOn?: string;
    template?: string;
  } = {};

  try {
    const [activeSpaces, activeResources, activePackages, activeTemplates] =
      await Promise.all([
        db.space.count({ where: { tenantId: tenant.id, isActive: true } }),
        db.resource.count({ where: { tenantId: tenant.id, isActive: true } }),
        db.package.count({ where: { tenantId: tenant.id, isActive: true } }),
        db.messageTemplate.count({
          where: { tenantId: tenant.id, isActive: true },
        }),
      ]);

    if (activeSpaces < 1 || activeResources < 1 || activePackages < 1) {
      fail("Seeded catalog does not have enough active pilot records.");
    }

    if (activeTemplates < 3) {
      fail("Expected at least 3 active message templates.");
    }

    const space = await createSpace({
      name: tempNames.space,
      capacity: 4,
      baseHourlyPrice: 125,
      description: "Temporary verifier space.",
      isActive: true,
    });

    if (!space.ok) {
      fail(`createSpace failed: ${space.error}`);
    }

    createdIds.space = space.data.id;

    const updatedSpace = await updateSpace(space.data.id, {
      capacity: 5,
      isActive: false,
    });

    if (!updatedSpace.ok || updatedSpace.data.capacity !== 5) {
      fail("updateSpace failed to update capacity.");
    }

    const resource = await createResource({
      name: tempNames.resource,
      type: ResourceType.OTHER,
      quantity: 2,
      unitPrice: 25,
      description: "Temporary verifier resource.",
      isActive: true,
    });

    if (!resource.ok) {
      fail(`createResource failed: ${resource.error}`);
    }

    createdIds.resource = resource.data.id;

    const updatedResource = await updateResource(resource.data.id, {
      quantity: 3,
    });

    if (!updatedResource.ok || updatedResource.data.quantity !== 3) {
      fail("updateResource failed to update quantity.");
    }

    const packageResult = await createPackage({
      name: tempNames.package,
      durationMinutes: 90,
      basePrice: 300,
      description: "Temporary verifier package.",
      defaultSpaceId: space.data.id,
      isActive: true,
    });

    if (!packageResult.ok) {
      fail(`createPackage failed: ${packageResult.error}`);
    }

    createdIds.package = packageResult.data.id;

    const updatedPackage = await updatePackage(packageResult.data.id, {
      durationMinutes: 120,
    });

    if (!updatedPackage.ok || updatedPackage.data.durationMinutes !== 120) {
      fail("updatePackage failed to update duration.");
    }

    const addOn = await createAddOn({
      name: tempNames.addOn,
      price: 45,
      description: "Temporary verifier add-on.",
      linkedResourceId: resource.data.id,
      isActive: true,
    });

    if (!addOn.ok) {
      fail(`createAddOn failed: ${addOn.error}`);
    }

    createdIds.addOn = addOn.data.id;

    const updatedAddOn = await updateAddOn(addOn.data.id, {
      price: 55,
    });

    if (!updatedAddOn.ok || updatedAddOn.data.price.toNumber() !== 55) {
      fail("updateAddOn failed to update price.");
    }

    const template = await createMessageTemplate({
      name: tempNames.template,
      type: TemplateType.OTHER,
      body: "Temporary verifier template.",
      isActive: true,
    });

    if (!template.ok) {
      fail(`createMessageTemplate failed: ${template.error}`);
    }

    createdIds.template = template.data.id;

    const updatedTemplate = await updateMessageTemplate(template.data.id, {
      body: "Temporary verifier template updated.",
    });

    if (!updatedTemplate.ok) {
      fail("updateMessageTemplate failed.");
    }

    const toggledTemplate = await toggleMessageTemplateActive(
      template.data.id,
      false
    );

    if (!toggledTemplate.ok || toggledTemplate.data.isActive !== false) {
      fail("toggleMessageTemplateActive failed.");
    }

    const contactsCsv = `name,email,phone,socialHandle,tags,notes
${tempNames.contact},${contactEmail},+33000000001,@verify,pilot;verify,First verifier contact
${tempNames.contact} Duplicate,${contactEmail},+33000000002,@verify2,pilot,Duplicate verifier contact`;
    const contactPreview = previewContactsImport(contactsCsv);

    if (contactPreview.validRows.length !== 2) {
      fail("previewContactsImport did not validate expected rows.");
    }

    const contactImport = await importContactsFromCsvText(contactsCsv);

    if (
      contactImport.importedRows !== 1 ||
      contactImport.skippedDuplicates !== 1
    ) {
      fail("importContactsFromCsvText did not handle duplicate email.");
    }

    const leadsCsv = `name,email,phone,socialHandle,source,status,requestedService,notes,nextActionAt
${tempNames.lead},${leadEmail},+33000000003,@verify-lead,INSTAGRAM,NEW,Verifier shoot,Temporary verifier lead,2026-06-12`;
    const leadPreview = previewLeadsImport(leadsCsv);

    if (leadPreview.validRows.length !== 1) {
      fail("previewLeadsImport did not validate expected row.");
    }

    const leadImport = await importLeadsFromCsvText(leadsCsv);

    if (leadImport.importedRows !== 1) {
      fail("importLeadsFromCsvText did not import expected row.");
    }

    const summary = {
      demoTenantSlug: tenant.slug,
      activeSpaces,
      activeResources,
      activePackages,
      activeTemplates,
      catalogActions: {
        space: Boolean(createdIds.space),
        resource: Boolean(createdIds.resource),
        package: Boolean(createdIds.package),
        addOn: Boolean(createdIds.addOn),
      },
      templateActions: {
        created: Boolean(createdIds.template),
        updated: updatedTemplate.ok,
        toggledInactive: toggledTemplate.ok && !toggledTemplate.data.isActive,
      },
      imports: {
        contacts: {
          validRows: contactPreview.validRows.length,
          importedRows: contactImport.importedRows,
          skippedDuplicates: contactImport.skippedDuplicates,
        },
        leads: {
          validRows: leadPreview.validRows.length,
          importedRows: leadImport.importedRows,
        },
      },
    };

    console.log(JSON.stringify(summary, null, 2));
  } finally {
    await db.lead.deleteMany({
      where: { tenantId: tenant.id, email: leadEmail },
    });
    await db.contact.deleteMany({
      where: { tenantId: tenant.id, email: contactEmail },
    });
    if (createdIds.template) {
      await db.messageTemplate.deleteMany({
        where: { tenantId: tenant.id, id: createdIds.template },
      });
    }
    if (createdIds.addOn) {
      await db.addOn.deleteMany({
        where: { tenantId: tenant.id, id: createdIds.addOn },
      });
    }
    if (createdIds.package) {
      await db.package.deleteMany({
        where: { tenantId: tenant.id, id: createdIds.package },
      });
    }
    if (createdIds.resource) {
      await db.resource.deleteMany({
        where: { tenantId: tenant.id, id: createdIds.resource },
      });
    }
    if (createdIds.space) {
      await db.space.deleteMany({
        where: { tenantId: tenant.id, id: createdIds.space },
      });
    }
    await db.$disconnect();
  }
}

main().catch((error) => {
  if (process.exitCode !== 1) {
    console.error(error);
    process.exitCode = 1;
  }
});
