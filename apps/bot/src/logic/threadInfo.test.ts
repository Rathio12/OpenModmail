/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { describe, expect, it } from "vitest";
import { changeTags, formatThreadInfo, threadLink } from "./threadInfo";

describe("thread info", () => {
  it("builds a dashboard link without a doubled slash", () => {
    expect(threadLink("https://support.example.org/", "t1")).toBe(
      "https://support.example.org/inbox/t1",
    );
  });

  it("lists the facts and the link", () => {
    const text = formatThreadInfo(
      {
        number: 7,
        subject: "Role missing",
        status: "WAITING_FOR_USER",
        priority: "HIGH",
        tags: ["boost"],
        createdAt: new Date("2026-12-01T00:00:00Z"),
        customer: { username: "sam" },
        assignee: null,
        category: { name: "Support" },
        team: null,
      },
      "https://x/inbox/t1",
    );
    expect(text).toContain("**#7** Role missing");
    expect(text).toContain("Status: waiting for user · Priority: high");
    expect(text).toContain("Assigned to: nobody");
    expect(text).toContain("Tags: boost");
    expect(text).toContain("https://x/inbox/t1");
  });

  it("adds a tag once and removes it case-insensitively", () => {
    expect(changeTags(["a"], "add", " B ")).toEqual(["a", "b"]);
    expect(changeTags(["a", "b"], "add", "b")).toEqual(["a", "b"]);
    expect(changeTags(["a", "b"], "remove", "B")).toEqual(["a"]);
  });
});
