import { describe, expect, it } from "vitest";

import { intervalsOverlap, isValidBookingRange } from "../interval";

const at = (hour: number, minute = 0) =>
  new Date(Date.UTC(2026, 5, 9, hour, minute));

describe("booking intervals", () => {
  it("returns true for overlapping ranges", () => {
    expect(intervalsOverlap(at(10), at(12), at(11), at(13))).toBe(true);
  });

  it("returns false for back-to-back ranges", () => {
    expect(intervalsOverlap(at(10), at(11), at(11), at(12))).toBe(false);
  });

  it("returns false when one booking is fully before another", () => {
    expect(intervalsOverlap(at(8), at(9), at(10), at(11))).toBe(false);
  });

  it("rejects equal start and end times", () => {
    expect(isValidBookingRange(at(10), at(10))).toBe(false);
  });

  it("rejects start times after end times", () => {
    expect(isValidBookingRange(at(12), at(10))).toBe(false);
  });
});
