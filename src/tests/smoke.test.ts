import { describe, expect, it } from "vitest";

import { DEMO_TENANT_SLUG } from "@/lib/demo-tenant";
import { seedDate } from "@/lib/seed-dates";
import {
  ACTIVE_BOOKING_STATUSES_FOR_CONFLICTS,
  BOOKING_STATUSES,
  LEAD_STATUSES,
} from "@/lib/studioops-enums";

describe("StudioOps foundation", () => {
  it("has a demo tenant slug for local development", () => {
    expect(DEMO_TENANT_SLUG).toBeTruthy();
    expect(DEMO_TENANT_SLUG).toContain("studio");
  });

  it("exposes expected MVP status helpers", () => {
    expect(LEAD_STATUSES).toContain("BOOKING_PENDING");
    expect(BOOKING_STATUSES).toContain("CANCELLED");
    expect(ACTIVE_BOOKING_STATUSES_FOR_CONFLICTS).toEqual([
      "PENDING_DEPOSIT",
      "CONFIRMED",
    ]);
  });

  it("builds predictable seed dates from a base date", () => {
    const base = new Date("2026-06-09T08:15:00.000Z");
    const result = seedDate(base, 2, 14, 30);

    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(5);
    expect(result.getDate()).toBe(11);
    expect(result.getHours()).toBe(14);
    expect(result.getMinutes()).toBe(30);
  });
});
