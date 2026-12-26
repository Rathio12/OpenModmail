/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

describe("csv", () => {
  it("quotes every field and doubles inner quotes", () => {
    expect(csvCell('a,"b"\nc')).toBe('"a,""b""\nc"');
    expect(csvCell("plain")).toBe('"plain"');
    expect(csvCell(null)).toBe('""');
    expect(csvCell(7)).toBe('"7"');
    expect(csvCell("a;=1+1")).toBe('"a;=1+1"');
  });
  it("neutralises spreadsheet formulas, also after whitespace", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe('"\'=HYPERLINK(1)"');
    expect(csvCell("-5+2")).toBe('"\'-5+2"');
    expect(csvCell("  @SUM(A1)")).toBe('"\'  @SUM(A1)"');
  });
  it("joins rows with CRLF", () => {
    expect(toCsv(["a", "b"], [[1, "x,y"]])).toBe('"a","b"\r\n"1","x,y"');
  });
});
