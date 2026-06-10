import { loadEnvFile } from "node:process";

import {
  ActivityType,
  BookingStatus,
  DepositStatus,
  LeadSource,
  LeadStatus,
  LostReason,
  Prisma,
  ResourceType,
  TemplateType,
} from "@prisma/client";

import { DEMO_TENANT_SLUG } from "../src/lib/demo-tenant";
import { createPrismaClient } from "../src/lib/prisma-client";
import { seedDate } from "../src/lib/seed-dates";

try {
  loadEnvFile(".env");
} catch {
  // Prisma CLI or the shell may already provide DATABASE_URL.
}

const prisma = createPrismaClient();

function money(value: number) {
  return new Prisma.Decimal(value);
}

async function resetDemoTenantData(tenantId: string) {
  await prisma.bookingAddOn.deleteMany({ where: { tenantId } });
  await prisma.bookingResource.deleteMany({ where: { tenantId } });
  await prisma.note.deleteMany({ where: { tenantId } });
  await prisma.activity.deleteMany({ where: { tenantId } });
  await prisma.booking.deleteMany({ where: { tenantId } });
  await prisma.lead.deleteMany({ where: { tenantId } });
  await prisma.contact.deleteMany({ where: { tenantId } });
  await prisma.messageTemplate.deleteMany({ where: { tenantId } });
  await prisma.addOn.deleteMany({ where: { tenantId } });
  await prisma.package.deleteMany({ where: { tenantId } });
  await prisma.resource.deleteMany({ where: { tenantId } });
  await prisma.space.deleteMany({ where: { tenantId } });
  await prisma.pipelineStage.deleteMany({ where: { tenantId } });
}

async function main() {
  const now = new Date();

  const tenant = await prisma.tenant.upsert({
    where: { slug: DEMO_TENANT_SLUG },
    update: { name: "Studio Lumi Demo" },
    create: {
      name: "Studio Lumi Demo",
      slug: DEMO_TENANT_SLUG,
    },
  });

  const owner = await prisma.user.upsert({
    where: {
      tenantId_email: {
        tenantId: tenant.id,
        email: "owner@studioops.local",
      },
    },
    update: {
      name: "Studio Lumi Owner",
      role: "OWNER",
    },
    create: {
      tenantId: tenant.id,
      name: "Studio Lumi Owner",
      email: "owner@studioops.local",
      role: "OWNER",
    },
  });

  await resetDemoTenantData(tenant.id);

  const stages = await Promise.all(
    [
      { name: "New", status: LeadStatus.NEW, sortOrder: 10, isDefault: true },
      {
        name: "Contacted",
        status: LeadStatus.CONTACTED,
        sortOrder: 20,
        isDefault: false,
      },
      {
        name: "Quoted",
        status: LeadStatus.QUOTED,
        sortOrder: 30,
        isDefault: false,
      },
      {
        name: "Booking Pending",
        status: LeadStatus.BOOKING_PENDING,
        sortOrder: 40,
        isDefault: false,
      },
      {
        name: "Booked",
        status: LeadStatus.BOOKED,
        sortOrder: 50,
        isDefault: false,
      },
      {
        name: "Lost",
        status: LeadStatus.LOST,
        sortOrder: 60,
        isDefault: false,
      },
    ].map((stage) =>
      prisma.pipelineStage.create({
        data: {
          tenantId: tenant.id,
          ...stage,
        },
      })
    )
  );

  const stageByName = new Map(stages.map((stage) => [stage.name, stage]));

  const spaces = await Promise.all(
    [
      {
        name: "Podcast Room",
        capacity: 4,
        baseHourlyPrice: 60,
        description: "Acoustically treated room for podcast and voice sessions.",
      },
      {
        name: "Photo Room",
        capacity: 6,
        baseHourlyPrice: 70,
        description: "Flexible photo space with paper rolls and natural light.",
      },
      {
        name: "Cyclorama Room",
        capacity: 8,
        baseHourlyPrice: 95,
        description: "White cyc wall for product, fashion, and campaign shoots.",
      },
    ].map((space) =>
      prisma.space.create({
        data: {
          tenantId: tenant.id,
          name: space.name,
          capacity: space.capacity,
          baseHourlyPrice: money(space.baseHourlyPrice),
          description: space.description,
        },
      })
    )
  );

  const spaceByName = new Map(spaces.map((space) => [space.name, space]));

  const resources = await Promise.all(
    [
      {
        name: "Sony Camera Kit",
        type: ResourceType.CAMERA,
        quantity: 1,
        unitPrice: 25,
        description: "Sony body with standard lens and cards.",
      },
      {
        name: "Podcast Microphone Kit",
        type: ResourceType.AUDIO,
        quantity: 1,
        unitPrice: 20,
        description: "Four microphones, stands, mixer, and headphones.",
      },
      {
        name: "LED Light Kit",
        type: ResourceType.LIGHTING,
        quantity: 2,
        unitPrice: 15,
        description: "Two bi-color panels with stands.",
      },
      {
        name: "Studio Operator",
        type: ResourceType.STAFF,
        quantity: 1,
        unitPrice: 40,
        description: "On-site operator for setup and session support.",
      },
      {
        name: "Backdrop Set",
        type: ResourceType.BACKDROP,
        quantity: 3,
        unitPrice: 10,
        description: "Colored paper and cloth backdrop set.",
      },
    ].map((resource) =>
      prisma.resource.create({
        data: {
          tenantId: tenant.id,
          name: resource.name,
          type: resource.type,
          quantity: resource.quantity,
          unitPrice: money(resource.unitPrice),
          description: resource.description,
        },
      })
    )
  );

  const resourceByName = new Map(
    resources.map((resource) => [resource.name, resource])
  );

  const packages = await Promise.all(
    [
      {
        name: "Podcast 1 Hour",
        durationMinutes: 60,
        basePrice: 80,
        defaultSpaceName: "Podcast Room",
        description: "Fast single-episode podcast recording session.",
      },
      {
        name: "Podcast 2 Hours",
        durationMinutes: 120,
        basePrice: 150,
        defaultSpaceName: "Podcast Room",
        description: "Long-form podcast or two-episode recording block.",
      },
      {
        name: "Photo Basic 1 Hour",
        durationMinutes: 60,
        basePrice: 90,
        defaultSpaceName: "Photo Room",
        description: "Simple portrait, content, or product photo booking.",
      },
      {
        name: "Cyclorama Shoot 2 Hours",
        durationMinutes: 120,
        basePrice: 220,
        defaultSpaceName: "Cyclorama Room",
        description: "Two-hour cyc room shoot with production time.",
      },
    ].map((studioPackage) =>
      prisma.package.create({
        data: {
          tenantId: tenant.id,
          name: studioPackage.name,
          durationMinutes: studioPackage.durationMinutes,
          basePrice: money(studioPackage.basePrice),
          defaultSpaceId: spaceByName.get(studioPackage.defaultSpaceName)?.id,
          description: studioPackage.description,
        },
      })
    )
  );

  const packageByName = new Map(
    packages.map((studioPackage) => [studioPackage.name, studioPackage])
  );

  const addOns = await Promise.all(
    [
      {
        name: "Extra Camera Kit",
        price: 25,
        resourceName: "Sony Camera Kit",
        description: "Second camera angle for recording or shoot coverage.",
      },
      {
        name: "Extra Light Kit",
        price: 15,
        resourceName: "LED Light Kit",
        description: "Additional lighting setup for larger scenes.",
      },
      {
        name: "Operator Support",
        price: 40,
        resourceName: "Studio Operator",
        description: "Hands-on operator support during the session.",
      },
      {
        name: "Backdrop Change",
        price: 10,
        resourceName: "Backdrop Set",
        description: "Backdrop swap during the booking.",
      },
    ].map((addOn) =>
      prisma.addOn.create({
        data: {
          tenantId: tenant.id,
          name: addOn.name,
          price: money(addOn.price),
          linkedResourceId: resourceByName.get(addOn.resourceName)?.id,
          description: addOn.description,
        },
      })
    )
  );

  const addOnByName = new Map(addOns.map((addOn) => [addOn.name, addOn]));

  const contacts = await Promise.all(
    [
      {
        name: "Maya Brooks",
        email: "maya.brooks@example.test",
        phone: "+1 555 0101",
        socialHandle: "@mayabcreative",
        tags: ["podcast", "repeat"],
        notes: "Runs a local founder interview show.",
      },
      {
        name: "Ethan Cole",
        email: "ethan.cole@example.test",
        phone: "+1 555 0102",
        socialHandle: "@ethancolephoto",
        tags: ["photo", "portrait"],
        notes: "Prefers weekday mornings.",
      },
      {
        name: "Nora Patel",
        email: "nora.patel@example.test",
        phone: "+1 555 0103",
        socialHandle: "@norapatelstudio",
        tags: ["cyclorama", "brand"],
        notes: "Brand team often needs operator support.",
      },
      {
        name: "Leo Martin",
        email: "leo.martin@example.test",
        phone: "+1 555 0104",
        socialHandle: "@leomakes",
        tags: ["content", "lighting"],
        notes: "Asked about multi-camera setup.",
      },
      {
        name: "Ava Chen",
        email: "ava.chen@example.test",
        phone: "+1 555 0105",
        socialHandle: "@avachenstudio",
        tags: ["event", "referral"],
        notes: "Referral from a previous client.",
      },
    ].map((contact) =>
      prisma.contact.create({
        data: {
          tenantId: tenant.id,
          ...contact,
        },
      })
    )
  );

  const contactByName = new Map(
    contacts.map((contact) => [contact.name, contact])
  );

  const leads = await Promise.all(
    [
      {
        contactName: "Maya Brooks",
        name: "Maya Brooks",
        source: LeadSource.INSTAGRAM,
        status: LeadStatus.BOOKED,
        stageName: "Booked",
        requestedService: "Podcast 2 Hours",
        requestedStart: seedDate(now, 7, 10),
        requestedEnd: seedDate(now, 7, 12),
        budget: 180,
        notes: "Booked after asking about microphone setup.",
        nextActionAt: seedDate(now, 6, 14),
      },
      {
        contactName: "Ethan Cole",
        name: "Ethan Cole",
        source: LeadSource.WEBSITE,
        status: LeadStatus.BOOKING_PENDING,
        stageName: "Booking Pending",
        requestedService: "Photo Basic 1 Hour",
        requestedStart: seedDate(now, 3, 15),
        requestedEnd: seedDate(now, 3, 16),
        budget: 130,
        notes: "Needs invoice and deposit link.",
        nextActionAt: seedDate(now, 1, 11),
      },
      {
        contactName: "Nora Patel",
        name: "Nora Patel",
        source: LeadSource.REFERRAL,
        status: LeadStatus.QUOTED,
        stageName: "Quoted",
        requestedService: "Cyclorama Shoot 2 Hours",
        requestedStart: seedDate(now, 10, 13),
        requestedEnd: seedDate(now, 10, 15),
        budget: 280,
        notes: "Quoted with operator support.",
        nextActionAt: seedDate(now, 2, 9),
      },
      {
        contactName: "Leo Martin",
        name: "Leo Martin",
        source: LeadSource.PHONE,
        status: LeadStatus.CONTACTED,
        stageName: "Contacted",
        requestedService: "Content shoot with extra lights",
        requestedStart: seedDate(now, 5, 16),
        requestedEnd: seedDate(now, 5, 18),
        budget: 220,
        notes: "Asked whether LED kit can be reserved.",
        nextActionAt: seedDate(now, 1, 16),
      },
      {
        contactName: "Ava Chen",
        name: "Ava Chen",
        source: LeadSource.WHATSAPP,
        status: LeadStatus.NEW,
        stageName: "New",
        requestedService: "Small launch event content",
        requestedStart: seedDate(now, 14, 18),
        requestedEnd: seedDate(now, 14, 20),
        budget: 300,
        notes: "Needs recommendation for room and equipment.",
        nextActionAt: seedDate(now, 0, 15),
      },
      {
        name: "Riley Stone",
        email: "riley.stone@example.test",
        phone: "+1 555 0106",
        socialHandle: "@rileystone",
        source: LeadSource.WALK_IN,
        status: LeadStatus.NEW,
        stageName: "New",
        requestedService: "Headshot session",
        requestedStart: seedDate(now, 9, 11),
        requestedEnd: seedDate(now, 9, 12),
        budget: 100,
        notes: "Walked in asking about same-week availability.",
        nextActionAt: seedDate(now, 1, 10),
      },
      {
        name: "Cam Jordan",
        email: "cam.jordan@example.test",
        phone: "+1 555 0107",
        socialHandle: "@camjordanmedia",
        source: LeadSource.OTHER,
        status: LeadStatus.LOST,
        stageName: "Lost",
        requestedService: "Cyclorama weekend shoot",
        requestedStart: seedDate(now, -4, 10),
        requestedEnd: seedDate(now, -4, 12),
        budget: 140,
        notes: "Weekend was unavailable.",
        nextActionAt: null,
        lostReason: LostReason.DATE_UNAVAILABLE,
      },
      {
        name: "June Rivera",
        email: "june.rivera@example.test",
        phone: "+1 555 0108",
        socialHandle: "@junerivera",
        source: LeadSource.REFERRAL,
        status: LeadStatus.QUOTED,
        stageName: "Quoted",
        requestedService: "Podcast pilot recording",
        requestedStart: seedDate(now, 12, 9),
        requestedEnd: seedDate(now, 12, 10),
        budget: 120,
        notes: "Wants first-reply template follow-up.",
        nextActionAt: seedDate(now, 3, 10),
      },
    ].map((lead) => {
      const contact = lead.contactName
        ? contactByName.get(lead.contactName)
        : undefined;

      return prisma.lead.create({
        data: {
          tenantId: tenant.id,
          contactId: contact?.id,
          name: lead.name,
          email: lead.email ?? contact?.email,
          phone: lead.phone ?? contact?.phone,
          socialHandle: lead.socialHandle ?? contact?.socialHandle,
          source: lead.source,
          status: lead.status,
          stageId: stageByName.get(lead.stageName)?.id,
          requestedStart: lead.requestedStart,
          requestedEnd: lead.requestedEnd,
          requestedService: lead.requestedService,
          budget: money(lead.budget),
          notes: lead.notes,
          nextActionAt: lead.nextActionAt,
          lostReason: lead.lostReason,
        },
      });
    })
  );

  const leadByName = new Map(leads.map((lead) => [lead.name, lead]));

  const bookings = await Promise.all([
    prisma.booking.create({
      data: {
        tenantId: tenant.id,
        contactId: contactByName.get("Maya Brooks")?.id,
        leadId: leadByName.get("Maya Brooks")?.id,
        spaceId: spaceByName.get("Podcast Room")!.id,
        packageId: packageByName.get("Podcast 2 Hours")?.id,
        startAt: seedDate(now, 7, 10),
        endAt: seedDate(now, 7, 12),
        totalPrice: money(170),
        depositAmount: money(50),
        depositStatus: DepositStatus.PAID,
        status: BookingStatus.CONFIRMED,
        notes: "Confirmed podcast recording. Client requested four mics.",
        bookingResources: {
          create: [
            {
              tenantId: tenant.id,
              resourceId: resourceByName.get("Podcast Microphone Kit")!.id,
              quantity: 1,
              price: money(20),
            },
          ],
        },
      },
    }),
    prisma.booking.create({
      data: {
        tenantId: tenant.id,
        contactId: contactByName.get("Ethan Cole")?.id,
        leadId: leadByName.get("Ethan Cole")?.id,
        spaceId: spaceByName.get("Photo Room")!.id,
        packageId: packageByName.get("Photo Basic 1 Hour")?.id,
        startAt: seedDate(now, 3, 15),
        endAt: seedDate(now, 3, 16),
        totalPrice: money(130),
        depositAmount: money(40),
        depositStatus: DepositStatus.REQUESTED,
        status: BookingStatus.PENDING_DEPOSIT,
        notes: "Deposit requested. Camera and one LED kit reserved.",
        bookingResources: {
          create: [
            {
              tenantId: tenant.id,
              resourceId: resourceByName.get("Sony Camera Kit")!.id,
              quantity: 1,
              price: money(25),
            },
            {
              tenantId: tenant.id,
              resourceId: resourceByName.get("LED Light Kit")!.id,
              quantity: 1,
              price: money(15),
            },
          ],
        },
        bookingAddOns: {
          create: [
            {
              tenantId: tenant.id,
              addOnId: addOnByName.get("Extra Camera Kit")!.id,
              quantity: 1,
              price: money(25),
            },
          ],
        },
      },
    }),
    prisma.booking.create({
      data: {
        tenantId: tenant.id,
        contactId: contactByName.get("Nora Patel")?.id,
        spaceId: spaceByName.get("Cyclorama Room")!.id,
        packageId: packageByName.get("Cyclorama Shoot 2 Hours")?.id,
        startAt: seedDate(now, -8, 13),
        endAt: seedDate(now, -8, 15),
        totalPrice: money(260),
        depositAmount: money(80),
        depositStatus: DepositStatus.PAID,
        status: BookingStatus.COMPLETED,
        notes: "Completed brand shoot with operator support.",
        completedAt: seedDate(now, -8, 15),
        bookingResources: {
          create: [
            {
              tenantId: tenant.id,
              resourceId: resourceByName.get("Studio Operator")!.id,
              quantity: 1,
              price: money(40),
            },
            {
              tenantId: tenant.id,
              resourceId: resourceByName.get("LED Light Kit")!.id,
              quantity: 1,
              price: money(15),
            },
          ],
        },
      },
    }),
    prisma.booking.create({
      data: {
        tenantId: tenant.id,
        contactId: contactByName.get("Ava Chen")?.id,
        spaceId: spaceByName.get("Photo Room")!.id,
        startAt: seedDate(now, 2, 10),
        endAt: seedDate(now, 2, 11),
        totalPrice: money(90),
        depositAmount: money(0),
        depositStatus: DepositStatus.WAIVED,
        status: BookingStatus.CANCELLED,
        notes: "Cancelled by client. Should not block future conflict checks.",
        cancelledAt: seedDate(now, 1, 12),
        bookingResources: {
          create: [
            {
              tenantId: tenant.id,
              resourceId: resourceByName.get("Backdrop Set")!.id,
              quantity: 1,
              price: money(10),
            },
          ],
        },
      },
    }),
    prisma.booking.create({
      data: {
        tenantId: tenant.id,
        contactId: contactByName.get("Leo Martin")?.id,
        leadId: leadByName.get("Leo Martin")?.id,
        spaceId: spaceByName.get("Photo Room")!.id,
        startAt: seedDate(now, 5, 16),
        endAt: seedDate(now, 5, 18),
        totalPrice: money(180),
        depositAmount: money(0),
        depositStatus: DepositStatus.NOT_REQUESTED,
        status: BookingStatus.DRAFT,
        notes: "Draft booking linked to lead while quote is being finalized.",
        bookingResources: {
          create: [
            {
              tenantId: tenant.id,
              resourceId: resourceByName.get("LED Light Kit")!.id,
              quantity: 2,
              price: money(30),
            },
          ],
        },
      },
    }),
  ]);

  await prisma.note.createMany({
    data: [
      {
        tenantId: tenant.id,
        contactId: contactByName.get("Maya Brooks")?.id,
        body: "Repeat client. Prefers reminder the morning before recording.",
        createdById: owner.id,
      },
      {
        tenantId: tenant.id,
        leadId: leadByName.get("Nora Patel")?.id,
        body: "Quote includes operator support and one LED kit.",
        createdById: owner.id,
      },
      {
        tenantId: tenant.id,
        bookingId: bookings[1].id,
        body: "Waiting on deposit before confirming booking.",
        createdById: owner.id,
      },
    ],
  });

  await prisma.activity.createMany({
    data: [
      {
        tenantId: tenant.id,
        type: ActivityType.LEAD_CREATED,
        message: "Lead created from Instagram inquiry.",
        leadId: leadByName.get("Maya Brooks")?.id,
        contactId: contactByName.get("Maya Brooks")?.id,
        createdById: owner.id,
      },
      {
        tenantId: tenant.id,
        type: ActivityType.BOOKING_CREATED,
        message: "Confirmed podcast booking created.",
        bookingId: bookings[0].id,
        contactId: contactByName.get("Maya Brooks")?.id,
        createdById: owner.id,
      },
      {
        tenantId: tenant.id,
        type: ActivityType.DEPOSIT_UPDATED,
        message: "Deposit requested for photo booking.",
        bookingId: bookings[1].id,
        leadId: leadByName.get("Ethan Cole")?.id,
        metadata: { depositStatus: DepositStatus.REQUESTED },
        createdById: owner.id,
      },
      {
        tenantId: tenant.id,
        type: ActivityType.LEAD_STATUS_CHANGED,
        message: "Lead marked lost because requested date was unavailable.",
        leadId: leadByName.get("Cam Jordan")?.id,
        metadata: { lostReason: LostReason.DATE_UNAVAILABLE },
        createdById: owner.id,
      },
    ],
  });

  await prisma.messageTemplate.createMany({
    data: [
      {
        tenantId: tenant.id,
        name: "First reply to inquiry",
        type: TemplateType.FIRST_REPLY,
        body: "Hi {{name}}, thanks for reaching out to Studio Lumi. What date, time, and studio setup are you hoping to book?",
      },
      {
        tenantId: tenant.id,
        name: "Quote message",
        type: TemplateType.QUOTE,
        body: "Here is your quote for {{service}}: {{totalPrice}}. It includes the room, selected resources, and setup time.",
      },
      {
        tenantId: tenant.id,
        name: "Booking confirmation",
        type: TemplateType.BOOKING_CONFIRMATION,
        body: "Your Studio Lumi booking is confirmed for {{startAt}}. We will have {{spaceName}} ready for you.",
      },
      {
        tenantId: tenant.id,
        name: "Deposit request",
        type: TemplateType.DEPOSIT_REQUEST,
        body: "To secure your booking, please send the deposit of {{depositAmount}} by {{dueDate}}.",
      },
      {
        tenantId: tenant.id,
        name: "Reminder before booking",
        type: TemplateType.REMINDER,
        body: "Reminder: your session at Studio Lumi is tomorrow at {{startTime}}. Reply here if anything changes.",
      },
      {
        tenantId: tenant.id,
        name: "Follow-up after session",
        type: TemplateType.FOLLOW_UP,
        body: "Thanks for booking with Studio Lumi. We would love to help with your next session whenever you are ready.",
      },
      {
        tenantId: tenant.id,
        name: "Lost lead follow-up",
        type: TemplateType.LOST_LEAD_FOLLOW_UP,
        body: "Thanks again for considering Studio Lumi. If another date opens up, we would be happy to help.",
      },
    ],
  });

  console.log(`Seeded ${tenant.name} (${tenant.slug})`);
  console.log("Created demo user, stages, spaces, resources, packages, add-ons, contacts, leads, bookings, notes, activities, and templates.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
