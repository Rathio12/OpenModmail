/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */
import { describe, expect, it } from "vitest";
import { isHexColor, luminance, themeForBackground } from "./background";

describe("personal background", () => {
  it("accepts only #rrggbb", () => {
    expect(isHexColor("#101820")).toBe(true);
    expect(isHexColor("#ABCDEF")).toBe(true);
    for (const bad of ["101820", "#fff", "#12345g", "red", "#1018201", null, 5]) {
      expect(isHexColor(bad)).toBe(false);
    }
  });
  it("measures luminance at the extremes", () => {
    expect(luminance("#000000")).toBe(0);
    expect(luminance("#ffffff")).toBeCloseTo(1, 5);
  });
  it("picks light mode for pale colours and dark mode for deep ones", () => {
    expect(themeForBackground("#f4f1ea")).toBe("light");
    expect(themeForBackground("#0b1118")).toBe("dark");
    expect(themeForBackground("#2a1f4a")).toBe("dark");
  });
});
