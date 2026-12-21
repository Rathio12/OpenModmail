import { describe, expect, it } from "vitest";
import { SeenSet } from "./dedupe";

describe("SeenSet", () => {
  it("reports first sightings only", () => {
    const s = new SeenSet();
    expect(s.add("a")).toBe(true);
    expect(s.add("a")).toBe(false);
  });
  it("evicts the oldest entry when full", () => {
    const s = new SeenSet(2);
    s.add("a");
    s.add("b");
    s.add("c");
    expect(s.add("a")).toBe(true);
  });
});
