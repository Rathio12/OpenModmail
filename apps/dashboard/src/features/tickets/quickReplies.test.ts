/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */
/** Personal page background: validation, readability, and applying it to the document. */
import { describe, expect, it } from "vitest";
import {
  DEFAULT_QUICK_REPLIES,
  MAX_QUICK_REPLIES,
  appendReply,
  parseQuickReplies,
  quickRepliesFor,
} from "./quickReplies";

describe("quick replies", () => {
  it("falls back to the defaults only when nothing was saved", () => {
    expect(quickRepliesFor(undefined)).toBe(DEFAULT_QUICK_REPLIES);
    expect(quickRepliesFor([])).toEqual([]);
    expect(quickRepliesFor(["Hi"])).toEqual(["Hi"]);
  });
  it("parses one reply per line and drops blanks and duplicates", () => {
    expect(parseQuickReplies(" Hello \n\nHello\r\nThanks ")).toEqual(["Hello", "Thanks"]);
  });
  it("keeps at most the allowed number and length", () => {
    const many = Array.from({ length: 20 }, (_, i) => `r${i}`).join("\n");
    expect(parseQuickReplies(many)).toHaveLength(MAX_QUICK_REPLIES);
    expect(parseQuickReplies("x".repeat(500))[0]).toHaveLength(300);
  });
  it("appends with a single space and respects the message limit", () => {
    expect(appendReply("", "Hi")).toBe("Hi");
    expect(appendReply("Hello  ", "Thanks")).toBe("Hello Thanks");
    expect(appendReply("a".repeat(3999), "bcd")).toHaveLength(4000);
  });
});
