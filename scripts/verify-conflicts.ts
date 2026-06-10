import { loadEnvFile } from "node:process";

import { BookingStatus } from "@prisma/client";

import { checkBookingConflicts } from "../src/features/bookings/conflicts";
import { DEMO_TENANT_SLUG } from "../src/lib/demo-tenant";
import { createPrismaClient } from "../src/lib/prisma-client";

try {
  loadEnvFile(".env");
} catch {
  // Environment variables may already be provided by the shell or Prisma CLI.
}

const prisma = createPrismaClient();

function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60_000);
}

function fail(message: string): never {
  console.error(message);
  process.exitCode = 1;
  throw new Error(message);
}

async function main() {
  const tenant = await prisma.tenant.findUnique({
    where: { slug: DEMO_TENANT_SLUG },
    select: { id: true, slug: true },
  });

  if (!tenant) {
    fail(`Missing demo tenant: ${DEMO_TENANT_SLUG}`);
  }

  const confirmedPodcastBooking = await prisma.booking.findFirst({
    where: {
      tenantId: tenant.id,
      status: BookingStatus.CONFIRMED,
      space: { name: "Podcast Room" },
    },
    select: {
      id: true,
      spaceId: true,
      startAt: true,
      endAt: true,
    },
  });

  const photoBookingWithCamera = await prisma.booking.findFirst({
    where: {
      tenantId: tenant.id,
      status: BookingStatus.PENDING_DEPOSIT,
      bookingResources: {
        some: {
          resource: { name: "Sony Camera Kit" },
        },
      },
    },
    select: {
      startAt: true,
      endAt: true,
    },
  });

  const cancelledBooking = await prisma.booking.findFirst({
    where: {
      tenantId: tenant.id,
      status: BookingStatus.CANCELLED,
    },
    select: {
      spaceId: true,
      startAt: true,
      endAt: true,
    },
  });

  const podcastRoom = await prisma.space.findUnique({
    where: {
      tenantId_name: {
        tenantId: tenant.id,
        name: "Podcast Room",
      },
    },
    select: { id: true },
  });
  const photoRoom = await prisma.space.findUnique({
    where: {
      tenantId_name: {
        tenantId: tenant.id,
        name: "Photo Room",
      },
    },
    select: { id: true },
  });
  const sonyCamera = await prisma.resource.findUnique({
    where: {
      tenantId_name: {
        tenantId: tenant.id,
        name: "Sony Camera Kit",
      },
    },
    select: { id: true },
  });

  if (
    !confirmedPodcastBooking ||
    !photoBookingWithCamera ||
    !cancelledBooking ||
    !podcastRoom ||
    !photoRoom ||
    !sonyCamera
  ) {
    fail("Missing seeded records needed for conflict verification.");
  }

  const sameSpace = await checkBookingConflicts({
    tenantId: tenant.id,
    spaceId: confirmedPodcastBooking.spaceId,
    startAt: addMinutes(confirmedPodcastBooking.startAt, 30),
    endAt: addMinutes(confirmedPodcastBooking.endAt, -15),
  });

  const backToBack = await checkBookingConflicts({
    tenantId: tenant.id,
    spaceId: confirmedPodcastBooking.spaceId,
    startAt: confirmedPodcastBooking.endAt,
    endAt: addMinutes(confirmedPodcastBooking.endAt, 60),
  });

  const sharedCamera = await checkBookingConflicts({
    tenantId: tenant.id,
    spaceId: podcastRoom.id,
    startAt: photoBookingWithCamera.startAt,
    endAt: photoBookingWithCamera.endAt,
    resources: [{ resourceId: sonyCamera.id, quantity: 1 }],
  });

  const cancelledIgnored = await checkBookingConflicts({
    tenantId: tenant.id,
    spaceId: cancelledBooking.spaceId,
    startAt: cancelledBooking.startAt,
    endAt: cancelledBooking.endAt,
  });

  const summary = {
    demoTenantSlug: tenant.slug,
    sameSpaceConflict: sameSpace.conflicts.some(
      (conflict) => conflict.type === "SPACE_CONFLICT"
    ),
    backToBackHasConflicts: backToBack.hasConflicts,
    sharedCameraConflict: sharedCamera.conflicts.some(
      (conflict) =>
        conflict.type === "RESOURCE_CONFLICT" &&
        conflict.resourceId === sonyCamera.id
    ),
    cancelledBookingBlocks: cancelledIgnored.hasConflicts,
  };

  console.log(JSON.stringify(summary, null, 2));

  if (!summary.sameSpaceConflict) {
    fail("Expected overlapping same-space booking to return a space conflict.");
  }

  if (summary.backToBackHasConflicts) {
    fail("Expected back-to-back booking to return no conflicts.");
  }

  if (!summary.sharedCameraConflict) {
    fail("Expected overlapping shared camera request to return a resource conflict.");
  }

  if (summary.cancelledBookingBlocks) {
    fail("Expected cancelled booking to be ignored by availability checks.");
  }
}

main()
  .catch((error) => {
    if (process.exitCode !== 1) {
      console.error(error);
      process.exitCode = 1;
    }
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
