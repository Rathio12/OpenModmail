/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export interface DayHours {
  /** 24-hour "HH:MM". */
  open: string;
  close: string;
}

export interface BusinessHours {
  enabled: boolean;
  /** IANA time zone, for example "Europe/Berlin". */
  timezone: string;
  days: Record<Weekday, DayHours | null>;
  /** Sent to a customer who opens a thread outside these hours. */
  offlineMessage: string;
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Returns a message for the first problem, or null when the schedule is usable. */
export function hoursError(h: BusinessHours): string | null {
  if (!validTimezone(h.timezone)) return "Enter a valid time zone, for example Europe/Berlin.";
  for (const d of WEEKDAYS) {
    const day = h.days[d];
    if (!day) continue;
    if (!TIME.test(day.open) || !TIME.test(day.close)) return "Use the HH:MM format for times.";
    if (day.open >= day.close) return "Each day must close after it opens.";
  }
  return null;
}

/** True when `now` falls inside the schedule. A disabled schedule is always open. */
export function isOpenNow(h: BusinessHours, now: Date = new Date()): boolean {
  if (!h.enabled) return true;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: h.timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = h.days[get("weekday").slice(0, 3).toLowerCase() as Weekday];
  if (!day) return false;
  const time = `${get("hour")}:${get("minute")}`;
  return time >= day.open && time < day.close;
}

export const DEFAULT_BUSINESS_HOURS: BusinessHours = {
  enabled: false,
  timezone: "UTC",
  days: {
    mon: { open: "09:00", close: "17:00" },
    tue: { open: "09:00", close: "17:00" },
    wed: { open: "09:00", close: "17:00" },
    thu: { open: "09:00", close: "17:00" },
    fri: { open: "09:00", close: "17:00" },
    sat: null,
    sun: null,
  },
  offlineMessage: "We are outside our support hours. A staff member will reply when we are back.",
};
