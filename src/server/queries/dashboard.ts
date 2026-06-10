import { BookingStatus, DepositStatus, LeadStatus } from "@prisma/client";

import { db } from "@/lib/db";

import { getDemoTenantId } from "./tenant";

export async function getDashboardSummary(params: {
  from?: Date;
  to?: Date;
} = {}) {
  const tenantId = await getDemoTenantId();
  const bookingDateFilter =
    params.from || params.to
      ? {
          startAt: {
            ...(params.from ? { gte: params.from } : {}),
            ...(params.to ? { lte: params.to } : {}),
          },
        }
      : {};
  const leadDateFilter =
    params.from || params.to
      ? {
          createdAt: {
            ...(params.from ? { gte: params.from } : {}),
            ...(params.to ? { lte: params.to } : {}),
          },
        }
      : {};

  const [
    leadsCount,
    bookedLeadsCount,
    bookings,
    unpaidDepositsCount,
    noShowsCount,
    topLeadSources,
  ] = await Promise.all([
    db.lead.count({
      where: { tenantId, ...leadDateFilter },
    }),
    db.lead.count({
      where: {
        tenantId,
        status: { in: [LeadStatus.BOOKED, LeadStatus.BOOKING_PENDING] },
        ...leadDateFilter,
      },
    }),
    db.booking.findMany({
      where: { tenantId, ...bookingDateFilter },
      select: {
        status: true,
        totalPrice: true,
      },
    }),
    db.booking.count({
      where: {
        tenantId,
        depositStatus: DepositStatus.REQUESTED,
        ...bookingDateFilter,
      },
    }),
    db.booking.count({
      where: {
        tenantId,
        status: BookingStatus.NO_SHOW,
        ...bookingDateFilter,
      },
    }),
    db.lead.groupBy({
      by: ["source"],
      where: { tenantId, ...leadDateFilter },
      _count: { source: true },
      orderBy: { _count: { source: "desc" } },
      take: 5,
    }),
  ]);

  const bookingsCount = bookings.length;
  const revenueBookingStatuses: BookingStatus[] = [
    BookingStatus.PENDING_DEPOSIT,
    BookingStatus.CONFIRMED,
  ];
  const bookedRevenue = bookings
    .filter((booking) => revenueBookingStatuses.includes(booking.status))
    .reduce((total, booking) => total + booking.totalPrice.toNumber(), 0);
  const completedRevenue = bookings
    .filter((booking) => booking.status === BookingStatus.COMPLETED)
    .reduce((total, booking) => total + booking.totalPrice.toNumber(), 0);

  return {
    leadsCount,
    bookingsCount,
    leadToBookingConversionEstimate:
      leadsCount > 0 ? bookedLeadsCount / leadsCount : 0,
    unpaidDepositsCount,
    bookedRevenue,
    completedRevenue,
    noShowsCount,
    topLeadSources: topLeadSources.map((source) => ({
      source: source.source,
      count: source._count.source,
    })),
  };
}

export async function getDashboardAttentionItems() {
  const tenantId = await getDemoTenantId();
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(startOfToday);
  endOfToday.setDate(endOfToday.getDate() + 1);
  const sevenDaysFromNow = new Date(now);
  sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

  const [
    newLeads,
    dueLeads,
    upcomingBookings,
    unpaidDepositBookings,
    todaysBookings,
  ] = await Promise.all([
    db.lead.findMany({
      where: { tenantId, status: LeadStatus.NEW },
      orderBy: { createdAt: "asc" },
      take: 5,
    }),
    db.lead.findMany({
      where: {
        tenantId,
        nextActionAt: { lte: endOfToday },
        status: { notIn: [LeadStatus.BOOKED, LeadStatus.LOST] },
      },
      orderBy: { nextActionAt: "asc" },
      take: 5,
    }),
    db.booking.findMany({
      where: {
        tenantId,
        startAt: { gte: now, lte: sevenDaysFromNow },
        status: {
          in: [
            BookingStatus.DRAFT,
            BookingStatus.PENDING_DEPOSIT,
            BookingStatus.CONFIRMED,
          ],
        },
      },
      include: { contact: true, lead: true, space: true },
      orderBy: { startAt: "asc" },
      take: 7,
    }),
    db.booking.findMany({
      where: {
        tenantId,
        depositStatus: DepositStatus.REQUESTED,
        status: { in: [BookingStatus.PENDING_DEPOSIT, BookingStatus.CONFIRMED] },
      },
      include: { contact: true, lead: true, space: true },
      orderBy: { startAt: "asc" },
      take: 5,
    }),
    db.booking.findMany({
      where: {
        tenantId,
        startAt: { gte: startOfToday, lt: endOfToday },
      },
      include: { contact: true, lead: true, space: true },
      orderBy: { startAt: "asc" },
    }),
  ]);

  return {
    newLeads,
    dueLeads,
    upcomingBookings,
    unpaidDepositBookings,
    todaysBookings,
  };
}
