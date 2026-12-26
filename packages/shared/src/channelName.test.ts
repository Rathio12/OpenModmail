/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */
import { describe, expect, it } from "vitest";
import {
  DEFAULT_CHANNEL_TEMPLATE,
  DEFAULT_CLOSED_TEMPLATE,
  renderChannelName,
  slugForDiscord,
  templateError,
} from "./channelName";

describe("channel name templates", () => {
  it("keeps the defaults valid and rendering the old names", () => {
    expect(templateError(DEFAULT_CHANNEL_TEMPLATE)).toBeNull();
    expect(templateError(DEFAULT_CLOSED_TEMPLATE)).toBeNull();
    expect(renderChannelName(DEFAULT_CHANNEL_TEMPLATE, { number: 7 })).toBe("modmail-7");
    expect(renderChannelName(DEFAULT_CLOSED_TEMPLATE, { number: 7 })).toBe("closed-7");
  });
  it("rejects templates that could clash or break", () => {
    expect(templateError("")).not.toBeNull();
    expect(templateError("x".repeat(61) + "{number}")).not.toBeNull();
    expect(templateError("support")).toMatch(/\{number\}/);
    expect(templateError("{number}-{role}")).toMatch(/Unknown placeholder/);
    expect(templateError("{number}-{")).toMatch(/Unbalanced/);
    expect(templateError("help-{user}-{number}")).toBeNull();
  });
  it("makes safe Discord names", () => {
    expect(slugForDiscord("Ada Lovelace!")).toBe("ada-lovelace");
    expect(slugForDiscord("Zoë  Ñandú")).toBe("zoe-nandu");
    expect(slugForDiscord("@everyone")).toBe("everyone");
    expect(renderChannelName("help-{user}-{number}", { number: 12, user: "Ada L." })).toBe(
      "help-ada-l-12",
    );
    expect(renderChannelName("{user}-{number}", { number: 3, user: "日本語" })).toBe("user-3");
    expect(renderChannelName("{number}", { number: 5 })).toBe("5");
    expect(
      renderChannelName("a".repeat(50) + "{user}".repeat(20) + "{number}", {
        number: 1,
        user: "bbbbbbbbbb",
      }).length,
    ).toBeLessThanOrEqual(100);
  });

  it("handles very long runs of dashes in linear time", () => {
    const started = Date.now();
    expect(slugForDiscord("-".repeat(200_000) + "a" + "-".repeat(200_000))).toBe("a");
    expect(Date.now() - started).toBeLessThan(500);
  });
});
