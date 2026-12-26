/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { readdirSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ config: {} as Record<string, unknown> }));
const db = vi.hoisted(() => ({
  prisma: {
    integration: {
      findUnique: vi.fn(async () => ({ config: store.config })),
      upsert: vi.fn(async (arg: { update: { config: Record<string, unknown> } }) => {
        store.config = arg.update.config;
        return {};
      }),
    },
  },
}));
vi.mock("@openmodmail/database", () => db);
vi.mock("../log", () => ({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

import { icon, setIcons } from "../logic/icons";
import { syncEmojis } from "./emoji";

const FILES = readdirSync(new URL("../../assets/emoji/", import.meta.url));
const NAMES = FILES.map((f) => f.replace(/\.(png|gif)$/, ""));

beforeEach(() => {
  store.config = {};
});
afterEach(() => {
  setIcons(new Map());
  delete process.env.ICON_DM_USER_ID;
});

function client(existing: string[]) {
  const create = vi.fn(async ({ name }: { name: string }) => ({
    name,
    toString: () => `<:${name}:1>`,
  }));
  const remove = vi.fn(async () => undefined);
  const send = vi.fn(async () => undefined);
  return {
    create,
    remove,
    send,
    c: {
      application: {
        emojis: {
          fetch: async () =>
            new Map(existing.map((n) => [n, { name: n, toString: () => `<:${n}:9>` }])),
          create,
          delete: remove,
        },
      },
      users: { fetch: vi.fn(async () => ({ send })) },
    } as never,
  };
}

describe("emoji sync", () => {
  it("uploads the whole pack the first time and makes it available", async () => {
    const { c, create, remove } = client([]);
    await syncEmojis(c, "w1");
    expect(create).toHaveBeenCalledTimes(FILES.length);
    expect(remove).not.toHaveBeenCalled();
    expect(icon("reply")).toBe("<:om_reply:1>");
  });

  it("replaces emoji uploaded from an older pack, and leaves other emoji alone", async () => {
    const { c, create, remove } = client([...NAMES, "party"]);
    await syncEmojis(c, "w1");
    expect(remove).toHaveBeenCalledTimes(NAMES.length);
    expect(create).toHaveBeenCalledTimes(FILES.length);
  });

  it("keeps existing emoji when the pack has not changed", async () => {
    const first = client([]);
    await syncEmojis(first.c, "w1");
    const { c, create, remove } = client(NAMES);
    await syncEmojis(c, "w1");
    expect(remove).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
    expect(icon("mail")).toBe("<:om_mail:9>");
  });

  it("sends nothing by DM unless a user id is set", async () => {
    const { c, send } = client([]);
    await syncEmojis(c, "w1");
    expect(send).not.toHaveBeenCalled();
  });

  it("sends the files to the configured user once, ten per message", async () => {
    process.env.ICON_DM_USER_ID = "42";
    const { c, send } = client([]);
    await syncEmojis(c, "w1");
    expect(send).toHaveBeenCalledTimes(Math.ceil(FILES.length / 10));
    send.mockClear();
    await syncEmojis(c, "w1");
    expect(send).not.toHaveBeenCalled();
  });
});
