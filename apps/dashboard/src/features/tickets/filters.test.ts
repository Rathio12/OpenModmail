/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { describe, expect, it } from "vitest";
import { ACTIVE_STATUSES, parseFilters, serializeFilters, toApiFilters } from "./filters";

describe("ticket filters", () => {
  it("round-trips through the URL and omits defaults", () => {
    const f = parseFilters(new URLSearchParams("q=refund&priority=HIGH&page=2"));
    expect(f).toMatchObject({ q: "refund", priority: "HIGH", page: 2, status: "" });
    expect(serializeFilters(f).toString()).toBe("q=refund&priority=HIGH&page=2");
    expect(serializeFilters({ ...f, q: "", priority: "", page: 1 }, {}).toString()).toBe("");
  });
  it("ignores invalid values and keeps defaults", () => {
    const f = parseFilters(new URLSearchParams("status=bogus&priority=nope&page=-4"), {
      status: "active",
    });
    expect(f).toMatchObject({ status: "active", priority: "", page: 1 });
  });
  it("treats status=all as no status filter even when the default is active", () => {
    const f = parseFilters(new URLSearchParams("status=all"), { status: "active" });
    expect(f.status).toBe("");
    expect(toApiFilters(f, 25).status).toBeUndefined();
  });
  it("keeps the category in the URL and sends it as categoryId", () => {
    const f = parseFilters(new URLSearchParams("category=c1"));
    expect(f.category).toBe("c1");
    expect(serializeFilters(f).toString()).toBe("category=c1");
    expect(toApiFilters(f, 25).categoryId).toBe("c1");
    expect(toApiFilters(parseFilters(new URLSearchParams("")), 25).categoryId).toBeUndefined();
  });
  it("maps to API filters", () => {
    const f = parseFilters(new URLSearchParams("status=active&assignee=me&q=%20x%20"));
    expect(toApiFilters(f, 25)).toMatchObject({
      status: ACTIVE_STATUSES,
      assignee: "me",
      q: "x",
      pageSize: 25,
    });
  });
});
