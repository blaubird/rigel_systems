import { loadEnvFile } from "node:process";

import { BookingStatus, DepositStatus, LeadSource, LeadStatus } from "@prisma/client";

import {
  createBooking,
  updateBooking,
  updateBookingDepositStatus,
  updateBookingStatus,
} from "../src/server/actions/bookings";
import { createLead, updateLeadStatus } from "../src/server/actions/leads";
import { createNote } from "../src/server/actions/notes";
import { listLeads } from "../src/server/queries/leads";
import { getDashboardSummary } from "../src/server/queries/dashboard";
import { getDemoTenant } from "../src/server/queries/tenant";
import { db } from "../src/lib/db";

try {
  loadEnvFile(".env");
} catch {
  // Environment variables may already be provided by the shell or Prisma CLI.
}

function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60_000);
}

function fail(message: string): never {
  console.error(message);
  process.exitCode = 1;
  throw new Error(message);
}

async function main() {
  const tenant = await getDemoTenant();
  const leadCountBefore = (await listLeads({ limit: 100 })).length;
  const testName = `Verify Action Lead ${Date.now()}`;
  let createdLeadId: string | undefined;
  let draftBookingId: string | undefined;
  let createdBookingNoteId: string | undefined;
  let workflowBookingId: string | undefined;
  let workflowBookingOriginalStatus: BookingStatus | undefined;
  let workflowBookingOriginalDepositStatus: DepositStatus | undefined;

  try {
    const createdLead = await createLead({
      name: testName,
      source: LeadSource.WEBSITE,
      status: LeadStatus.NEW,
      requestedService: "Verification booking",
      notes: "Temporary lead created by db:verify-actions.",
    });

    if (!createdLead.ok) {
      fail(`Expected createLead to succeed: ${createdLead.error}`);
    }

    createdLeadId = createdLead.data.id;

    const updatedLead = await updateLeadStatus(
      createdLead.data.id,
      LeadStatus.CONTACTED
    );

    if (!updatedLead.ok || updatedLead.data.status !== LeadStatus.CONTACTED) {
      fail("Expected updateLeadStatus to move lead to CONTACTED.");
    }

    const confirmedPodcastBooking = await db.booking.findFirst({
      where: {
        tenantId: tenant.id,
        status: BookingStatus.CONFIRMED,
        space: { name: "Podcast Room" },
      },
      include: {
        bookingResources: true,
      },
    });
    const podcastRoom = await db.space.findUnique({
      where: {
        tenantId_name: {
          tenantId: tenant.id,
          name: "Podcast Room",
        },
      },
    });
    const photoRoom = await db.space.findUnique({
      where: {
        tenantId_name: {
          tenantId: tenant.id,
          name: "Photo Room",
        },
      },
    });

    if (!confirmedPodcastBooking || !podcastRoom || !photoRoom) {
      fail("Missing seeded booking or spaces for action verification.");
    }

    const workflowBooking = await db.booking.findFirst({
      where: {
        tenantId: tenant.id,
        status: BookingStatus.DRAFT,
      },
    });

    if (!workflowBooking) {
      fail("Missing seeded draft booking for workflow action verification.");
    }

    workflowBookingId = workflowBooking.id;
    workflowBookingOriginalStatus = workflowBooking.status;
    workflowBookingOriginalDepositStatus = workflowBooking.depositStatus;

    const conflictAttempt = await createBooking({
      contactId: confirmedPodcastBooking.contactId ?? undefined,
      leadId: confirmedPodcastBooking.leadId ?? undefined,
      spaceId: confirmedPodcastBooking.spaceId,
      startAt: addMinutes(confirmedPodcastBooking.startAt, 15),
      endAt: addMinutes(confirmedPodcastBooking.endAt, -15),
      totalPrice: 99,
      status: BookingStatus.CONFIRMED,
    });

    if (conflictAttempt.ok || conflictAttempt.code !== "BOOKING_CONFLICT") {
      fail("Expected overlapping confirmed booking to return BOOKING_CONFLICT.");
    }

    const draft = await createBooking({
      leadId: createdLead.data.id,
      spaceId: photoRoom.id,
      startAt: addMinutes(confirmedPodcastBooking.endAt, 120),
      endAt: addMinutes(confirmedPodcastBooking.endAt, 180),
      totalPrice: 0,
      status: BookingStatus.DRAFT,
      notes: "Temporary draft created by db:verify-actions.",
    });

    if (!draft.ok || draft.data.status !== BookingStatus.DRAFT) {
      fail("Expected non-conflicting draft booking to be created.");
    }

    draftBookingId = draft.data.id;

    const updateSelf = await updateBooking(confirmedPodcastBooking.id, {
      spaceId: confirmedPodcastBooking.spaceId,
      startAt: confirmedPodcastBooking.startAt,
      endAt: confirmedPodcastBooking.endAt,
      totalPrice: confirmedPodcastBooking.totalPrice.toNumber(),
      status: confirmedPodcastBooking.status,
      resources: confirmedPodcastBooking.bookingResources.map((resource) => ({
        resourceId: resource.resourceId,
        quantity: resource.quantity,
        price: resource.price.toNumber(),
      })),
    });

    if (!updateSelf.ok) {
      fail("Expected updateBooking to exclude the booking being edited.");
    }

    const statusUpdate = await updateBookingStatus(
      workflowBooking.id,
      BookingStatus.CONFIRMED
    );

    if (!statusUpdate.ok || statusUpdate.data.status !== BookingStatus.CONFIRMED) {
      fail("Expected updateBookingStatus to confirm a draft booking.");
    }

    const depositUpdate = await updateBookingDepositStatus(
      workflowBooking.id,
      DepositStatus.REQUESTED
    );

    if (
      !depositUpdate.ok ||
      depositUpdate.data.depositStatus !== DepositStatus.REQUESTED
    ) {
      fail("Expected updateBookingDepositStatus to mark deposit REQUESTED.");
    }

    const bookingNote = await createNote({
      bookingId: workflowBooking.id,
      body: "Temporary booking note created by db:verify-actions.",
    });

    if (!bookingNote.ok) {
      fail("Expected createNote to add a booking note.");
    }

    createdBookingNoteId = bookingNote.data.id;

    const dashboardSummary = await getDashboardSummary();

    if (
      typeof dashboardSummary.leadsCount !== "number" ||
      typeof dashboardSummary.bookingsCount !== "number" ||
      !Array.isArray(dashboardSummary.topLeadSources)
    ) {
      fail("Dashboard summary returned an unexpected shape.");
    }

    const summary = {
      demoTenantSlug: tenant.slug,
      leadCountBefore,
      tempLeadCreated: Boolean(createdLeadId),
      leadStatusAfterUpdate: updatedLead.ok ? updatedLead.data.status : null,
      bookingConflictCode: conflictAttempt.ok ? null : conflictAttempt.code,
      draftBookingCreated: Boolean(draftBookingId),
      updateExcludedSelf: updateSelf.ok,
      bookingStatusAfterUpdate: statusUpdate.ok ? statusUpdate.data.status : null,
      depositStatusAfterUpdate: depositUpdate.ok
        ? depositUpdate.data.depositStatus
        : null,
      bookingNoteCreated: Boolean(createdBookingNoteId),
      dashboard: {
        leadsCount: dashboardSummary.leadsCount,
        bookingsCount: dashboardSummary.bookingsCount,
        unpaidDepositsCount: dashboardSummary.unpaidDepositsCount,
      },
    };

    console.log(JSON.stringify(summary, null, 2));
  } finally {
    if (createdBookingNoteId) {
      await db.note.delete({ where: { id: createdBookingNoteId } });
    }
    if (
      workflowBookingId &&
      workflowBookingOriginalStatus &&
      workflowBookingOriginalDepositStatus
    ) {
      await db.booking.update({
        where: { id: workflowBookingId },
        data: {
          status: workflowBookingOriginalStatus,
          depositStatus: workflowBookingOriginalDepositStatus,
          completedAt: null,
          cancelledAt: null,
        },
      });
    }
    if (draftBookingId) {
      await db.booking.delete({ where: { id: draftBookingId } });
    }
    if (createdLeadId) {
      await db.lead.delete({ where: { id: createdLeadId } });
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
