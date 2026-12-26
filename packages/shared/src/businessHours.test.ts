/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { describe, expect, it } from "vitest";
import { DEFAULT_BUSINESS_HOURS, hoursError, isOpenNow, type BusinessHours } from "./businessHours";

const on: BusinessHours = { ...DEFAULT_BUSINESS_HOURS, enabled: true };

describe("business hours", () => {
  it("is always open when disabled", () => {
    expect(isOpenNow(DEFAULT_BUSINESS_HOURS, new Date("2026-12-27T03:00:00Z"))).toBe(true);
  });
  it("checks the weekday and time in the schedule's time zone", () => {
    // Monday 10:00 UTC
    expect(isOpenNow(on, new Date("2026-12-28T10:00:00Z"))).toBe(true);
    // Monday 17:00 UTC is the closing time, so closed
    expect(isOpenNow(on, new Date("2026-12-28T17:00:00Z"))).toBe(false);
    // Sunday has no hours
    expect(isOpenNow(on, new Date("2026-12-27T10:00:00Z"))).toBe(false);
    // Monday 03:00 UTC is Monday 12:00 in Tokyo
    expect(isOpenNow({ ...on, timezone: "Asia/Tokyo" }, new Date("2026-12-28T03:00:00Z"))).toBe(
      true,
    );
    // Sunday 20:00 UTC is already Monday 05:00 in Tokyo, before opening
    expect(isOpenNow({ ...on, timezone: "Asia/Tokyo" }, new Date("2026-12-27T20:00:00Z"))).toBe(
      false,
    );
  });
  it("validates the schedule", () => {
    expect(hoursError(on)).toBeNull();
    expect(hoursError({ ...on, timezone: "Nowhere/City" })).toMatch(/time zone/);
    expect(
      hoursError({ ...on, days: { ...on.days, mon: { open: "9:00", close: "17:00" } } }),
    ).toMatch(/HH:MM/);
    expect(
      hoursError({ ...on, days: { ...on.days, mon: { open: "17:00", close: "09:00" } } }),
    ).toMatch(/after it opens/);
  });
});
