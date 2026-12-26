/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { describe, expect, it } from "vitest";
import { MAX_VIEWS, addView, removeView } from "./viewList";

describe("saved views", () => {
  it("adds, replaces by name and removes", () => {
    let v = addView([], " Mine ", "?assignee=me");
    expect(v).toEqual([{ name: "Mine", query: "assignee=me" }]);
    v = addView(v, "Mine", "assignee=me&priority=HIGH");
    expect(v).toHaveLength(1);
    expect(v[0]!.query).toBe("assignee=me&priority=HIGH");
    expect(removeView(v, "Mine")).toEqual([]);
  });
  it("ignores empty names and empty filters", () => {
    expect(addView([], "", "q=x")).toEqual([]);
    expect(addView([], "x", "")).toEqual([]);
  });
  it("stops at the limit", () => {
    let v = addView([], "n0", "q=0");
    for (let i = 1; i < MAX_VIEWS + 3; i++) v = addView(v, "n" + i, "q=" + i);
    expect(v).toHaveLength(MAX_VIEWS);
  });
});
