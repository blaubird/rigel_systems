import Link from "next/link";

import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/leads", label: "Leads" },
  { href: "/clients", label: "Clients" },
  { href: "/bookings", label: "Bookings" },
  { href: "/catalog", label: "Catalog" },
  { href: "/templates", label: "Templates" },
  { href: "/import", label: "Import" },
  { href: "/settings", label: "Settings" },
];

export function AppNav() {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
        <Link href="/dashboard" className="text-lg font-semibold">
          StudioOps MVP
        </Link>
        <nav className="flex flex-wrap gap-2">
          {navItems.map((item) => (
            <Button key={item.href} asChild variant="ghost" size="sm">
              <Link href={item.href}>{item.label}</Link>
            </Button>
          ))}
        </nav>
      </div>
    </header>
  );
}
