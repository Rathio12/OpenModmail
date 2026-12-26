/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { describe, expect, it, vi } from "vitest";

vi.mock("@openmodmail/database", () => ({ prisma: {} }));
vi.mock("../config", () => ({ loadConfig: () => ({}) }));

import { MAX_IMAGE_BYTES, sniffImage } from "../logic/image";
import { defaultImage } from "./branding";

describe("default bot images", () => {
  it.each(["logo", "banner"] as const)("the bundled %s is a PNG Discord accepts", async (kind) => {
    const buf = await defaultImage(kind);
    expect(sniffImage(buf)).toBe("image/png");
    expect(buf.length).toBeLessThan(MAX_IMAGE_BYTES);
  });
});
