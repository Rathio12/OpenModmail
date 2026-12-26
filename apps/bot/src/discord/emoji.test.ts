/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { readdirSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../log", () => ({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

import { icon, setIcons } from "../logic/icons";
import { syncEmojis } from "./emoji";

afterEach(() => {
  setIcons(new Map());
  delete process.env.ICON_DM_USER_ID;
});

function client(existing: string[]) {
  const create = vi.fn(async ({ name }: { name: string }) => ({
    name,
    toString: () => `<:${name}:1>`,
  }));
  const send = vi.fn(async () => undefined);
  return {
    create,
    send,
    c: {
      application: {
        emojis: {
          fetch: async () =>
            new Map(existing.map((n) => [n, { name: n, toString: () => `<:${n}:9>` }])),
          create,
        },
      },
      users: { fetch: vi.fn(async () => ({ send })) },
    } as never,
  };
}

describe("emoji sync", () => {
  it("uploads only the missing emoji and makes all of them available", async () => {
    const { c, create } = client(["om_mail"]);
    await syncEmojis(c);
    expect(create).not.toHaveBeenCalledWith(expect.objectContaining({ name: "om_mail" }));
    expect(create).toHaveBeenCalledTimes(23);
    expect(icon("mail")).toBe("<:om_mail:9>");
    expect(icon("reply")).toBe("<:om_reply:1>");
  });

  it("sends nothing by DM unless a user id is set", async () => {
    const { c, send } = client([]);
    await syncEmojis(c);
    expect(send).not.toHaveBeenCalled();
  });

  it("sends the new files to the configured user, ten per message", async () => {
    process.env.ICON_DM_USER_ID = "42";
    const { c, send } = client([]);
    await syncEmojis(c);
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("does not message again when everything already exists", async () => {
    process.env.ICON_DM_USER_ID = "42";
    const names = readdirSync(new URL("../../assets/emoji/", import.meta.url)).map((f) =>
      f.replace(/\.(png|gif)$/, ""),
    );
    const { c, send } = client(names);
    await syncEmojis(c);
    expect(send).not.toHaveBeenCalled();
  });
});
