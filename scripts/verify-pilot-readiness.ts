import { loadEnvFile } from "node:process";

import {
  BookingStatus,
  DepositStatus,
  LeadSource,
  LeadStatus,
  ResourceType,
  TemplateType,
} from "@prisma/client";

import { db } from "../src/lib/db";
import {
  createAddOn,
  createBooking,
  createLead,
  createMessageTemplate,
  createNote,
  createPackage,
  createResource,
  createSpace,
  toggleMessageTemplateActive,
  updateAddOn,
  updateBookingDepositStatus,
  updateBookingStatus,
  updateLeadStatus,
  updateMessageTemplate,
  updatePackage,
  updateResource,
  updateSpace,
  updateTenantSettings,
  convertLeadToBookingDraft,
} from "../src/server/actions";
import {
  importContactsFromCsvText,
  importLeadsFromCsvText,
  previewContactsImport,
  previewLeadsImport,
} from "../src/server/import";
import { getDashboardAttentionItems, getDashboardSummary } from "../src/server/queries/dashboard";
import { getBookingDetail } from "../src/server/queries/bookings";
import { getPilotConfigurationStatus } from "../src/server/queries/pilot-config";
import { getDemoTenant } from "../src/server/queries/tenant";

try {
  loadEnvFile(".env");
} catch {
  // Environment variables may already be provided by the shell or Prisma CLI.
}

type Check = {
  name: string;
  ok: boolean;
  detail?: unknown;
};

const checks: Check[] = [];

function pass(name: string, detail?: unknown) {
  checks.push({ name, ok: true, detail });
}

function fail(name: string, detail?: unknown): never {
  checks.push({ name, ok: false, detail });
  throw new Error(`${name}: ${JSON.stringify(detail)}`);
}

function expectCheck(name: string, condition: unknown, detail?: unknown) {
  if (!condition) {
    fail(name, detail);
  }

  pass(name, detail);
}

function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60_000);
}

async function main() {
  const tenant = await getDemoTenant();
  const originalTenant = { name: tenant.name, slug: tenant.slug };
  const suffix = Date.now();
  const marker = `Pilot Verify ${suffix}`;
  const tempBookingIds: string[] = [];
  const tempLeadIds: string[] = [];
  const tempContactEmails = [
    `pilot-contact-${suffix}@example.com`,
    `pilot-lead-${suffix}@example.com`,
    `manual-lead-${suffix}@example.com`,
  ];
  const tempIds: {
    space?: string;
    resource?: string;
    package?: string;
    addOn?: string;
    template?: string;
    leadNote?: string;
    bookingNote?: string;
  } = {};

  try {
    expectCheck("Demo tenant exists", Boolean(tenant.id), {
      slug: tenant.slug,
    });

    const counts = {
      spaces: await db.space.count({ where: { tenantId: tenant.id } }),
      resources: await db.resource.count({ where: { tenantId: tenant.id } }),
      packages: await db.package.count({ where: { tenantId: tenant.id } }),
      leads: await db.lead.count({ where: { tenantId: tenant.id } }),
      bookings: await db.booking.count({ where: { tenantId: tenant.id } }),
      templates: await db.messageTemplate.count({ where: { tenantId: tenant.id } }),
    };
    expectCheck(
      "Seed counts are sane",
      counts.spaces >= 1 &&
        counts.resources >= 1 &&
        counts.packages >= 1 &&
        counts.leads >= 1 &&
        counts.bookings >= 1 &&
        counts.templates >= 3,
      counts
    );

    const pilotStatus = await getPilotConfigurationStatus();
    expectCheck("Pilot checklist passes", pilotStatus.ready, pilotStatus.checklist);

    const updatedTenant = await updateTenantSettings({
      name: `${originalTenant.name} Verify`,
      slug: `${originalTenant.slug}-verify`,
    });
    expectCheck("Tenant settings update works", updatedTenant.ok, updatedTenant);
    const restoredTenant = await updateTenantSettings(originalTenant);
    expectCheck("Tenant settings restore works", restoredTenant.ok, restoredTenant);

    const space = await createSpace({
      name: `${marker} Space`,
      capacity: 2,
      baseHourlyPrice: 111,
      description: "Temporary pilot verifier space.",
      isActive: true,
    });
    expectCheck("Catalog temporary space create works", space.ok, space);
    if (!space.ok) return;
    tempIds.space = space.data.id;

    const updatedSpace = await updateSpace(space.data.id, {
      capacity: 3,
      isActive: false,
    });
    expectCheck(
      "Catalog temporary space update/deactivate works",
      updatedSpace.ok && updatedSpace.data.capacity === 3 && !updatedSpace.data.isActive,
      updatedSpace
    );

    const resource = await createResource({
      name: `${marker} Resource`,
      type: ResourceType.OTHER,
      quantity: 2,
      unitPrice: 12,
      description: "Temporary pilot verifier resource.",
      isActive: true,
    });
    expectCheck("Catalog temporary resource create works", resource.ok, resource);
    if (!resource.ok) return;
    tempIds.resource = resource.data.id;

    const updatedResource = await updateResource(resource.data.id, {
      quantity: 3,
      isActive: false,
    });
    expectCheck(
      "Catalog temporary resource update/deactivate works",
      updatedResource.ok &&
        updatedResource.data.quantity === 3 &&
        !updatedResource.data.isActive,
      updatedResource
    );

    const packageResult = await createPackage({
      name: `${marker} Package`,
      durationMinutes: 45,
      basePrice: 99,
      description: "Temporary pilot verifier package.",
      defaultSpaceId: space.data.id,
      isActive: true,
    });
    expectCheck("Catalog temporary package create works", packageResult.ok, packageResult);
    if (!packageResult.ok) return;
    tempIds.package = packageResult.data.id;

    const updatedPackage = await updatePackage(packageResult.data.id, {
      durationMinutes: 60,
      isActive: false,
    });
    expectCheck(
      "Catalog temporary package update/deactivate works",
      updatedPackage.ok &&
        updatedPackage.data.durationMinutes === 60 &&
        !updatedPackage.data.isActive,
      updatedPackage
    );

    const addOn = await createAddOn({
      name: `${marker} Add-on`,
      price: 33,
      description: "Temporary pilot verifier add-on.",
      linkedResourceId: resource.data.id,
      isActive: true,
    });
    expectCheck("Catalog temporary add-on create works", addOn.ok, addOn);
    if (!addOn.ok) return;
    tempIds.addOn = addOn.data.id;

    const updatedAddOn = await updateAddOn(addOn.data.id, {
      price: 44,
      isActive: false,
    });
    expectCheck(
      "Catalog temporary add-on update/deactivate works",
      updatedAddOn.ok &&
        updatedAddOn.data.price.toNumber() === 44 &&
        !updatedAddOn.data.isActive,
      updatedAddOn
    );

    const template = await createMessageTemplate({
      name: `${marker} Template`,
      type: TemplateType.OTHER,
      body: "Temporary pilot verifier template.",
      isActive: true,
    });
    expectCheck("Template create works", template.ok, template);
    if (!template.ok) return;
    tempIds.template = template.data.id;

    const updatedTemplate = await updateMessageTemplate(template.data.id, {
      body: "Temporary pilot verifier template updated.",
    });
    const toggledTemplate = await toggleMessageTemplateActive(template.data.id, false);
    expectCheck(
      "Template update/toggle active works",
      updatedTemplate.ok && toggledTemplate.ok && !toggledTemplate.data.isActive,
      { updatedTemplate, toggledTemplate }
    );

    const contactsCsv = `name,email,phone,socialHandle,tags,notes
${marker} Contact,${tempContactEmails[0]},+33000111001,@pilot-contact,pilot;verify,Valid contact
${marker} Duplicate,${tempContactEmails[0]},+33000111002,@pilot-duplicate,pilot,Duplicate contact`;
    const invalidContactsCsv = `name,email,phone,socialHandle,tags,notes
,bad@example.com,+33000111999,@missing-name,pilot,Missing name`;
    const contactPreview = previewContactsImport(invalidContactsCsv);
    expectCheck(
      "Contacts import reports invalid rows",
      contactPreview.invalidRows.length === 1,
      contactPreview
    );
    const contactImport = await importContactsFromCsvText(contactsCsv);
    expectCheck(
      "Contacts import accepts valid CSV and avoids duplicates",
      contactImport.importedRows === 1 && contactImport.skippedDuplicates === 1,
      contactImport
    );

    const leadsCsv = `name,email,phone,socialHandle,source,status,requestedService,notes,nextActionAt
${marker} Imported Lead,${tempContactEmails[1]},+33000111003,@pilot-lead,INSTAGRAM,NEW,Verifier shoot,Valid lead,2026-06-12`;
    const invalidLeadsCsv = `name,email,phone,socialHandle,source,status,requestedService,notes,nextActionAt
${marker} Bad Lead,bad-lead-${suffix}@example.com,+33000111004,@bad-source,NOT_A_SOURCE,NEW,Verifier shoot,Bad source,not-a-date`;
    const leadPreview = previewLeadsImport(invalidLeadsCsv);
    expectCheck(
      "Leads import reports invalid rows",
      leadPreview.invalidRows.length === 1,
      leadPreview
    );
    const leadImport = await importLeadsFromCsvText(leadsCsv);
    expectCheck(
      "Leads import accepts valid CSV",
      leadImport.importedRows === 1,
      leadImport
    );

    const importedLead = await db.lead.findFirst({
      where: { tenantId: tenant.id, email: tempContactEmails[1] },
    });
    if (importedLead) {
      tempLeadIds.push(importedLead.id);
    }

    const manualLead = await createLead({
      name: `${marker} Manual Lead`,
      email: tempContactEmails[2],
      phone: "+33000111005",
      socialHandle: "@manual-pilot",
      source: LeadSource.WEBSITE,
      status: LeadStatus.NEW,
      requestedService: "Manual verifier booking",
      requestedStart: new Date("2031-01-03T10:00:00.000Z"),
      requestedEnd: new Date("2031-01-03T11:00:00.000Z"),
      notes: "Temporary manual lead.",
    });
    expectCheck("Manual lead creation works", manualLead.ok, manualLead);
    if (!manualLead.ok) return;
    tempLeadIds.push(manualLead.data.id);

    const leadStatus = await updateLeadStatus(manualLead.data.id, LeadStatus.CONTACTED);
    expectCheck(
      "Lead status update works",
      leadStatus.ok && leadStatus.data.status === LeadStatus.CONTACTED,
      leadStatus
    );

    const leadNote = await createNote({
      leadId: manualLead.data.id,
      body: "Temporary pilot verifier lead note.",
    });
    expectCheck("Lead note creation works", leadNote.ok, leadNote);
    if (leadNote.ok) {
      tempIds.leadNote = leadNote.data.id;
    }

    const activeSpace = await db.space.findFirst({
      where: { tenantId: tenant.id, isActive: true },
      orderBy: { name: "asc" },
    });
    const activePackage = await db.package.findFirst({
      where: { tenantId: tenant.id, isActive: true },
      orderBy: { name: "asc" },
    });
    if (!activeSpace) {
      fail("Active seeded space exists", { activeSpace });
    }

    const draft = await convertLeadToBookingDraft(manualLead.data.id, {
      spaceId: activeSpace.id,
      packageId: activePackage?.id,
      startAt: new Date("2031-01-03T10:00:00.000Z"),
      endAt: new Date("2031-01-03T11:00:00.000Z"),
      totalPrice: 123,
    });
    expectCheck("Lead converts to draft booking", draft.ok, draft);
    if (!draft.ok) return;
    tempBookingIds.push(draft.data.id);

    const draftDetail = await getBookingDetail(draft.data.id);
    expectCheck(
      "Draft booking appears in booking detail query",
      draftDetail?.status === BookingStatus.DRAFT,
      draftDetail
    );

    const manualBooking = await createBooking({
      contactId: draft.data.contactId ?? undefined,
      leadId: manualLead.data.id,
      spaceId: activeSpace.id,
      startAt: new Date("2031-01-04T10:00:00.000Z"),
      endAt: new Date("2031-01-04T11:00:00.000Z"),
      totalPrice: 150,
      depositAmount: 50,
      depositStatus: DepositStatus.NOT_REQUESTED,
      status: BookingStatus.CONFIRMED,
      notes: "Temporary pilot verifier manual booking.",
    });
    expectCheck("Manual booking creation works for non-conflicting time", manualBooking.ok, manualBooking);
    if (!manualBooking.ok) return;
    tempBookingIds.push(manualBooking.data.id);

    const seedConfirmedBooking = await db.booking.findFirst({
      where: {
        tenantId: tenant.id,
        status: BookingStatus.CONFIRMED,
      },
      include: { bookingResources: true },
      orderBy: { startAt: "asc" },
    });
    if (!seedConfirmedBooking) {
      fail("Seed confirmed booking exists", { seedConfirmedBooking });
    }

    const conflictingBooking = await createBooking({
      contactId: seedConfirmedBooking.contactId ?? undefined,
      leadId: seedConfirmedBooking.leadId ?? undefined,
      spaceId: seedConfirmedBooking.spaceId,
      startAt: addMinutes(seedConfirmedBooking.startAt, 15),
      endAt: addMinutes(seedConfirmedBooking.endAt, -15),
      totalPrice: 99,
      status: BookingStatus.CONFIRMED,
    });
    expectCheck(
      "Confirmed booking conflict is blocked",
      !conflictingBooking.ok && conflictingBooking.code === "BOOKING_CONFLICT",
      conflictingBooking
    );

    const backToBack = await createBooking({
      contactId: seedConfirmedBooking.contactId ?? undefined,
      leadId: seedConfirmedBooking.leadId ?? undefined,
      spaceId: seedConfirmedBooking.spaceId,
      startAt: seedConfirmedBooking.endAt,
      endAt: addMinutes(seedConfirmedBooking.endAt, 60),
      totalPrice: 99,
      status: BookingStatus.CONFIRMED,
    });
    expectCheck("Back-to-back booking is allowed", backToBack.ok, backToBack);
    if (backToBack.ok) {
      tempBookingIds.push(backToBack.data.id);
    }

    const sonyBooking = await db.booking.findFirst({
      where: {
        tenantId: tenant.id,
        status: { in: [BookingStatus.PENDING_DEPOSIT, BookingStatus.CONFIRMED] },
        bookingResources: {
          some: { resource: { name: "Sony Camera Kit" } },
        },
      },
      include: { bookingResources: { include: { resource: true } } },
    });
    const otherSpace = await db.space.findFirst({
      where: {
        tenantId: tenant.id,
        isActive: true,
        id: { not: sonyBooking?.spaceId ?? "" },
      },
    });
    const sonyResource = sonyBooking?.bookingResources.find(
      (item) => item.resource.name === "Sony Camera Kit"
    )?.resource;
    if (!sonyBooking || !otherSpace || !sonyResource) {
      fail("Seed resource conflict fixtures exist", {
        sonyBooking: Boolean(sonyBooking),
        otherSpace: Boolean(otherSpace),
        sonyResource: Boolean(sonyResource),
      });
    }

    const resourceConflict = await createBooking({
      contactId: sonyBooking.contactId ?? undefined,
      leadId: sonyBooking.leadId ?? undefined,
      spaceId: otherSpace.id,
      startAt: sonyBooking.startAt,
      endAt: sonyBooking.endAt,
      totalPrice: 99,
      status: BookingStatus.CONFIRMED,
      resources: [{ resourceId: sonyResource.id, quantity: 1, price: 0 }],
    });
    expectCheck(
      "Resource quantity conflict is blocked",
      !resourceConflict.ok && resourceConflict.code === "BOOKING_CONFLICT",
      resourceConflict
    );

    const cancelledBooking = await db.booking.findFirst({
      where: { tenantId: tenant.id, status: BookingStatus.CANCELLED },
    });
    if (!cancelledBooking) {
      fail("Seed cancelled booking exists", { cancelledBooking });
    }

    const overCancelled = await createBooking({
      contactId: cancelledBooking.contactId ?? undefined,
      leadId: cancelledBooking.leadId ?? undefined,
      spaceId: cancelledBooking.spaceId,
      startAt: cancelledBooking.startAt,
      endAt: cancelledBooking.endAt,
      totalPrice: 99,
      status: BookingStatus.CONFIRMED,
    });
    expectCheck("Cancelled booking does not block availability", overCancelled.ok, overCancelled);
    if (overCancelled.ok) {
      tempBookingIds.push(overCancelled.data.id);
    }

    const depositStatus = await updateBookingDepositStatus(
      manualBooking.data.id,
      DepositStatus.REQUESTED
    );
    expectCheck(
      "Booking deposit status update works",
      depositStatus.ok && depositStatus.data.depositStatus === DepositStatus.REQUESTED,
      depositStatus
    );

    const confirmedStatus = await updateBookingStatus(
      manualBooking.data.id,
      BookingStatus.CONFIRMED
    );
    const completedStatus = await updateBookingStatus(
      manualBooking.data.id,
      BookingStatus.COMPLETED
    );
    const cancelledStatus = await updateBookingStatus(
      manualBooking.data.id,
      BookingStatus.CANCELLED
    );
    const noShowStatus = await updateBookingStatus(
      manualBooking.data.id,
      BookingStatus.NO_SHOW
    );
    expectCheck(
      "Booking status updates work",
      confirmedStatus.ok &&
        completedStatus.ok &&
        cancelledStatus.ok &&
        noShowStatus.ok &&
        noShowStatus.data.status === BookingStatus.NO_SHOW,
      { confirmedStatus, completedStatus, cancelledStatus, noShowStatus }
    );

    const bookingNote = await createNote({
      bookingId: manualBooking.data.id,
      body: "Temporary pilot verifier booking note.",
    });
    expectCheck("Booking note creation works", bookingNote.ok, bookingNote);
    if (bookingNote.ok) {
      tempIds.bookingNote = bookingNote.data.id;
    }

    const [summary, attention] = await Promise.all([
      getDashboardSummary(),
      getDashboardAttentionItems(),
    ]);
    expectCheck(
      "Dashboard summary and attention items load",
      typeof summary.leadsCount === "number" &&
        typeof summary.bookingsCount === "number" &&
        Array.isArray(attention.newLeads) &&
        Array.isArray(attention.upcomingBookings),
      { summary, attentionCounts: Object.fromEntries(Object.entries(attention).map(([key, value]) => [key, value.length])) }
    );

    pass("Temporary test data cleanup scheduled", {
      tempBookingIds: tempBookingIds.length,
      tempLeadIds: tempLeadIds.length,
      tempContactEmails: tempContactEmails.length,
    });
  } finally {
    await updateTenantSettings(originalTenant).catch(() => undefined);
    await db.note.deleteMany({
      where: {
        tenantId: tenant.id,
        OR: [
          tempIds.leadNote ? { id: tempIds.leadNote } : undefined,
          tempIds.bookingNote ? { id: tempIds.bookingNote } : undefined,
          { body: { contains: "Temporary pilot verifier" } },
        ].filter(Boolean) as Array<{ id: string } | { body: { contains: string } }>,
      },
    });
    await db.booking.deleteMany({
      where: {
        tenantId: tenant.id,
        OR: [
          { id: { in: tempBookingIds } },
          { notes: { contains: "Temporary pilot verifier" } },
        ],
      },
    });
    await db.lead.deleteMany({
      where: {
        tenantId: tenant.id,
        OR: [
          { id: { in: tempLeadIds } },
          { email: { in: tempContactEmails } },
          { name: { startsWith: marker } },
        ],
      },
    });
    await db.contact.deleteMany({
      where: {
        tenantId: tenant.id,
        OR: [
          { email: { in: tempContactEmails } },
          { name: { startsWith: marker } },
        ],
      },
    });
    await db.messageTemplate.deleteMany({
      where: {
        tenantId: tenant.id,
        OR: [
          tempIds.template ? { id: tempIds.template } : undefined,
          { name: { startsWith: marker } },
        ].filter(Boolean) as Array<{ id: string } | { name: { startsWith: string } }>,
      },
    });
    await db.addOn.deleteMany({
      where: {
        tenantId: tenant.id,
        OR: [
          tempIds.addOn ? { id: tempIds.addOn } : undefined,
          { name: { startsWith: marker } },
        ].filter(Boolean) as Array<{ id: string } | { name: { startsWith: string } }>,
      },
    });
    await db.package.deleteMany({
      where: {
        tenantId: tenant.id,
        OR: [
          tempIds.package ? { id: tempIds.package } : undefined,
          { name: { startsWith: marker } },
        ].filter(Boolean) as Array<{ id: string } | { name: { startsWith: string } }>,
      },
    });
    await db.resource.deleteMany({
      where: {
        tenantId: tenant.id,
        OR: [
          tempIds.resource ? { id: tempIds.resource } : undefined,
          { name: { startsWith: marker } },
        ].filter(Boolean) as Array<{ id: string } | { name: { startsWith: string } }>,
      },
    });
    await db.space.deleteMany({
      where: {
        tenantId: tenant.id,
        OR: [
          tempIds.space ? { id: tempIds.space } : undefined,
          { name: { startsWith: marker } },
        ].filter(Boolean) as Array<{ id: string } | { name: { startsWith: string } }>,
      },
    });
    await db.$disconnect();
  }

  const summary = {
    ok: checks.every((check) => check.ok),
    passed: checks.filter((check) => check.ok).length,
    failed: checks.filter((check) => !check.ok).length,
    checks,
  };

  console.log(JSON.stringify(summary, null, 2));

  if (!summary.ok) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  const summary = {
    ok: false,
    passed: checks.filter((check) => check.ok).length,
    failed: checks.filter((check) => !check.ok).length || 1,
    error: error instanceof Error ? error.message : String(error),
    checks,
  };

  console.error(JSON.stringify(summary, null, 2));
  process.exitCode = 1;
});
