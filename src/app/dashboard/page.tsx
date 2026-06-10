import { AppNav } from "@/components/layout/app-nav";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getDashboardAttentionItems, getDashboardSummary } from "@/server/queries";

export const dynamic = "force-dynamic";

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function leadUrl(id: string) {
  return `/leads?lead=${id}`;
}

function bookingUrl(id: string) {
  return `/bookings?booking=${id}`;
}

export default async function DashboardPage() {
  const [summary, attention] = await Promise.all([
    getDashboardSummary(),
    getDashboardAttentionItems(),
  ]);
  const cards = [
    { label: "Leads", value: summary.leadsCount },
    { label: "Bookings", value: summary.bookingsCount },
    {
      label: "Conversion estimate",
      value: `${Math.round(summary.leadToBookingConversionEstimate * 100)}%`,
    },
    { label: "Unpaid deposits", value: summary.unpaidDepositsCount },
    { label: "Booked revenue", value: money(summary.bookedRevenue) },
    { label: "Completed revenue", value: money(summary.completedRevenue) },
    { label: "No-shows", value: summary.noShowsCount },
  ];
  const attentionSections = [
    {
      title: "New leads needing response",
      count: attention.newLeads.length,
      items: attention.newLeads.map((lead) => ({
        id: lead.id,
        href: leadUrl(lead.id),
        title: lead.name,
        detail: lead.requestedService ?? lead.source.replaceAll("_", " "),
        badge: lead.status,
      })),
      empty: "No new leads waiting.",
    },
    {
      title: "Next actions due",
      count: attention.dueLeads.length,
      items: attention.dueLeads.map((lead) => ({
        id: lead.id,
        href: leadUrl(lead.id),
        title: lead.name,
        detail: lead.nextActionAt
          ? `Due ${formatDate(lead.nextActionAt)}`
          : "No next action date",
        badge: lead.status,
      })),
      empty: "No due lead follow-ups.",
    },
    {
      title: "Upcoming bookings: next 7 days",
      count: attention.upcomingBookings.length,
      items: attention.upcomingBookings.map((booking) => ({
        id: booking.id,
        href: bookingUrl(booking.id),
        title: booking.contact?.name ?? booking.lead?.name ?? "Booking",
        detail: `${formatDate(booking.startAt)} - ${booking.space.name}`,
        badge: booking.status,
      })),
      empty: "No upcoming bookings in the next 7 days.",
    },
    {
      title: "Unpaid requested deposits",
      count: attention.unpaidDepositBookings.length,
      items: attention.unpaidDepositBookings.map((booking) => ({
        id: booking.id,
        href: bookingUrl(booking.id),
        title: booking.contact?.name ?? booking.lead?.name ?? "Booking",
        detail: `${formatDate(booking.startAt)} - ${booking.space.name}`,
        badge: booking.depositStatus,
      })),
      empty: "No requested deposits waiting for payment.",
    },
    {
      title: "Today's bookings",
      count: attention.todaysBookings.length,
      items: attention.todaysBookings.map((booking) => ({
        id: booking.id,
        href: bookingUrl(booking.id),
        title: booking.contact?.name ?? booking.lead?.name ?? "Booking",
        detail: `${formatDate(booking.startAt)} - ${booking.space.name}`,
        badge: booking.status,
      })),
      empty: "No bookings scheduled today.",
    },
  ];

  return (
    <>
      <AppNav />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Seeded StudioOps operating summary. Demo tenant: demo-studio.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <Card key={card.label}>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground">
                  {card.label}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold">
                {card.value}
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {attentionSections.map((section) => (
            <Card key={section.title}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-3 text-base">
                  <span>{section.title}</span>
                  <span className="text-sm font-normal text-muted-foreground">
                    {section.count}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {section.items.length === 0 ? (
                  <EmptyState message={section.empty} />
                ) : (
                  <ul className="flex flex-col gap-2 text-sm">
                    {section.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 border-b border-border pb-2 last:border-0"
                      >
                        <a className="min-w-0" href={item.href}>
                          <span className="block truncate font-medium">
                            {item.title}
                          </span>
                          <span className="block truncate text-muted-foreground">
                            {item.detail}
                          </span>
                        </a>
                        <StatusBadge value={item.badge} />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Top lead sources</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2 text-sm">
              {summary.topLeadSources.map((source) => (
                <li
                  key={source.source}
                  className="flex items-center justify-between border-b border-border pb-2 last:border-0"
                >
                  <span>{source.source.replaceAll("_", " ")}</span>
                  <span>{source.count}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
