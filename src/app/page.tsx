import {
  CalendarCheck,
  ChartNoAxesCombined,
  ClipboardList,
  ContactRound,
  DoorOpen,
  MessagesSquare,
  PackageCheck,
  Wrench,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const modules = [
  {
    name: "Leads",
    description: "Capture inquiries and move them toward a quote.",
    icon: ClipboardList,
  },
  {
    name: "Clients",
    description: "Keep contacts, notes, and repeat-booking context together.",
    icon: ContactRound,
  },
  {
    name: "Bookings",
    description: "Track confirmed sessions and required resources.",
    icon: CalendarCheck,
  },
  {
    name: "Spaces",
    description: "Manage rooms, studios, event areas, and availability.",
    icon: DoorOpen,
  },
  {
    name: "Resources",
    description: "Prevent equipment and operator double-booking.",
    icon: Wrench,
  },
  {
    name: "Packages",
    description: "Prepare common offers, add-ons, and quote building blocks.",
    icon: PackageCheck,
  },
  {
    name: "Templates",
    description: "Draft reusable reminder, deposit, and follow-up messages.",
    icon: MessagesSquare,
  },
  {
    name: "Dashboard",
    description: "Surface today, upcoming revenue, and operational risks.",
    icon: ChartNoAxesCombined,
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-10 px-6 py-8 sm:px-10 lg:px-12">
        <header className="flex flex-col gap-6 border-b border-border/70 pb-8 md:flex-row md:items-end md:justify-between">
          <div className="flex max-w-3xl flex-col gap-4">
            <p className="text-sm font-medium text-muted-foreground">
              ServiceOps CRM foundation
            </p>
            <div className="flex flex-col gap-3">
              <h1 className="text-4xl font-semibold tracking-normal text-foreground sm:text-5xl">
                StudioOps MVP
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
                Lead-to-booking command center for small studios.
              </p>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            Pilot configuration ready. Next task: Pilot readiness QA.
          </div>
        </header>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {modules.map((module) => {
            const Icon = module.icon;

            return (
              <Card key={module.name} className="border-border/80 bg-card/80">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
                      <Icon aria-hidden="true" />
                    </div>
                    <CardTitle>{module.name}</CardTitle>
                  </div>
                  <CardDescription>{module.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Reserved for an upcoming focused MVP task.
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </main>
  );
}
