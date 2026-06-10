import { BookingStatus, LeadSource } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { createBookingSchema, createLeadSchema } from "../index";

describe("server validation schemas", () => {
  it("accepts valid lead input", () => {
    const result = createLeadSchema.safeParse({
      name: "Valid Lead",
      source: LeadSource.WEBSITE,
    });

    expect(result.success).toBe(true);
  });

  it("rejects empty lead names", () => {
    const result = createLeadSchema.safeParse({
      name: " ",
      source: LeadSource.WEBSITE,
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid booking time ranges", () => {
    const startAt = new Date("2026-06-09T10:00:00.000Z");
    const result = createBookingSchema.safeParse({
      spaceId: "space-1",
      startAt,
      endAt: startAt,
      totalPrice: 100,
      status: BookingStatus.CONFIRMED,
    });

    expect(result.success).toBe(false);
  });
});
