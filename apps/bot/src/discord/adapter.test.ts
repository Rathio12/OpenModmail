/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

// Adapter tests: the Discord-facing code (slash commands, staff-channel replies, ticket channels,
// bot status) is driven with fake discord.js objects, so the logic is verified without a live server.
import { beforeEach, describe, expect, it, vi } from "vitest";

const core = vi.hoisted(() => {
  class AppError extends Error {
    constructor(
      public code: string,
      message: string,
    ) {
      super(message);
      this.name = "AppError";
    }
  }
  return {
    AppError,
    findTicketByChannel: vi.fn(),
    getTicket: vi.fn(),
    listMessages: vi.fn(async (): Promise<unknown[]> => []),
    postStaffMessage: vi.fn(async () => undefined),
    postSystemMessage: vi.fn(async () => undefined),
    claimTicket: vi.fn(async () => undefined),
    unclaimTicket: vi.fn(async () => undefined),
    closeTicket: vi.fn(async () => undefined),
    reopenTicket: vi.fn(async () => undefined),
    updateTicket: vi.fn(async () => undefined),
    assignTicket: vi.fn(async () => undefined),
    setTicketChannel: vi.fn(async () => undefined),
  };
});
const db = vi.hoisted(() => ({
  prisma: {
    guildLink: { findUnique: vi.fn(), findMany: vi.fn() },
    role: { findMany: vi.fn(async () => []) },
    user: { findUnique: vi.fn() },
    workspace: { findUnique: vi.fn() },
    ticket: { count: vi.fn(async () => 4) },
  },
}));
vi.mock("@openmodmail/core", () => core);
vi.mock("@openmodmail/database", () => db);

import { ActivityType, ChannelType, PermissionFlagsBits } from "discord.js";
import { COMMAND_DEFINITIONS, handleCommand } from "./commands";
import { handleStaffMessage } from "./staffChannel";
import { createTicketChannel, isExposedThread, setChannelClosed } from "./ticketChannels";
import { applyStatus } from "./branding";

const ctx = (client: unknown = {}) => ({ client, workspaceId: "w1" }) as never;
const TICKET = { id: "t1", number: 7 };

function interaction(name: string, opts: Record<string, unknown> = {}, over = {}) {
  const calls = { reply: [] as unknown[], editReply: [] as unknown[] };
  return {
    calls,
    i: {
      commandName: name,
      channelId: "c1",
      id: "int1",
      user: { id: "d1" },
      deferred: false,
      replied: false,
      guild: {
        members: {
          fetch: async () => ({
            id: "d1",
            displayName: "Mod",
            guild: { id: "g1" },
            roles: { cache: new Map() },
          }),
        },
      },
      options: {
        getString: (k: string) => opts[k],
        getUser: (k: string) => opts[k],
      },
      reply: async (p: unknown) => void calls.reply.push(p),
      deferReply: async function (this: { deferred: boolean }) {
        this.deferred = true;
      },
      editReply: async (p: unknown) => void calls.editReply.push(p),
      ...over,
    } as never,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  core.findTicketByChannel.mockResolvedValue(TICKET);
  db.prisma.guildLink.findUnique.mockResolvedValue({ roleMappings: {} });
  db.prisma.user.findUnique.mockResolvedValue({ id: "u1", alias: "Support Team" });
});

describe("slash commands", () => {
  it("registers every documented command", () => {
    expect(COMMAND_DEFINITIONS.map((c) => c.name).sort()).toEqual(
      [
        "assign",
        "claim",
        "close",
        "dashboard",
        "info",
        "transcript",
        "note",
        "priority",
        "reopen",
        "status",
        "tag",
        "unclaim",
      ].sort(),
    );
  });

  it("refuses to run outside a ticket channel", async () => {
    core.findTicketByChannel.mockResolvedValue(null);
    const { i, calls } = interaction("close");
    await handleCommand(ctx(), i);
    expect(JSON.stringify(calls.reply)).toContain("only works inside a modmail channel");
    expect(core.closeTicket).not.toHaveBeenCalled();
  });

  it("/close closes the thread", async () => {
    const { i, calls } = interaction("close");
    await handleCommand(ctx(), i);
    expect(core.closeTicket).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "discord" }),
      "t1",
    );
    expect(JSON.stringify(calls.editReply)).toContain("Thread closed.");
  });

  const FULL = {
    ...TICKET,
    subject: "Role missing",
    status: "OPEN",
    priority: "NORMAL",
    tags: ["boost"],
    createdAt: new Date("2026-12-01T00:00:00Z"),
    customer: { username: "sam" },
    assignee: null,
    category: null,
    team: null,
  };

  it("/status changes the status and refuses to close through it", async () => {
    core.findTicketByChannel.mockResolvedValue(FULL);
    const ok = interaction("status", { value: "RESOLVED" });
    await handleCommand(ctx(), ok.i);
    expect(core.updateTicket).toHaveBeenCalledWith(expect.anything(), "t1", { status: "RESOLVED" });
    expect(JSON.stringify(ok.calls.editReply)).toContain("resolved");
    core.updateTicket.mockClear();
    const closed = interaction("status", { value: "CLOSED" });
    await handleCommand(ctx(), closed.i);
    expect(core.updateTicket).not.toHaveBeenCalled();
    expect(JSON.stringify(closed.calls.editReply)).toContain("Unknown status");
  });

  it("/tag adds and removes tags", async () => {
    core.findTicketByChannel.mockResolvedValue(FULL);
    await handleCommand(ctx(), interaction("tag", { action: "add", tag: "VIP" }).i);
    expect(core.updateTicket).toHaveBeenLastCalledWith(expect.anything(), "t1", {
      tags: ["boost", "vip"],
    });
    await handleCommand(ctx(), interaction("tag", { action: "remove", tag: "boost" }).i);
    expect(core.updateTicket).toHaveBeenLastCalledWith(expect.anything(), "t1", { tags: [] });
  });

  it("/info and /dashboard link to the thread in the dashboard", async () => {
    core.findTicketByChannel.mockResolvedValue(FULL);
    core.getTicket.mockResolvedValue(FULL);
    const info = interaction("info");
    await handleCommand(ctx(), info.i);
    expect(JSON.stringify(info.calls.editReply)).toContain("/inbox/t1");
    expect(JSON.stringify(info.calls.editReply)).toContain("Role missing");
    const link = interaction("dashboard");
    await handleCommand(ctx(), link.i);
    expect(JSON.stringify(link.calls.editReply)).toContain("/inbox/t1");
  });

  it("/info and /dashboard are refused when the staff member cannot read threads", async () => {
    core.findTicketByChannel.mockResolvedValue(FULL);
    core.getTicket.mockRejectedValue(new core.AppError("forbidden", "Missing permission"));
    for (const name of ["info", "dashboard"]) {
      const { i, calls } = interaction(name);
      await handleCommand(ctx(), i);
      expect(JSON.stringify(calls.editReply)).not.toContain("/inbox/t1");
    }
  });

  it("/transcript replies with a text file", async () => {
    core.findTicketByChannel.mockResolvedValue(FULL);
    core.getTicket.mockResolvedValue({
      ...FULL,
      customer: { username: "sam.q" },
      createdAt: new Date(),
    });
    core.listMessages.mockResolvedValue([
      {
        id: "m1",
        createdAt: new Date("2026-12-26T10:00:00Z"),
        content: "Hello there",
        isInternal: false,
        authorUser: null,
        authorCustomer: { username: "sam.q" },
        authorName: null,
        attachments: [],
      },
    ]);
    const { i, calls } = interaction("transcript");
    await handleCommand(ctx(), i);
    const sent = calls.editReply[0] as { files: { name: string; attachment: Buffer }[] };
    expect(sent.files[0]!.name).toBe(`thread-${FULL.number}.txt`);
    expect(sent.files[0]!.attachment.toString()).toContain("sam.q\nHello there");
  });

  it("/claim needs a linked dashboard account", async () => {
    db.prisma.user.findUnique.mockResolvedValue(null);
    const { i, calls } = interaction("claim");
    await handleCommand(ctx(), i);
    expect(core.claimTicket).not.toHaveBeenCalled();
    expect(JSON.stringify(calls.reply)).toContain("Link your Discord account");
  });

  it("/note posts an internal, idempotent note", async () => {
    const { i } = interaction("note", { content: "check logs" });
    await handleCommand(ctx(), i);
    expect(core.postStaffMessage).toHaveBeenCalledWith(
      expect.objectContaining({ alias: "Support Team" }),
      "t1",
      expect.objectContaining({
        internal: true,
        idempotencyKey: "discord:int1",
        content: "check logs",
      }),
    );
  });

  it("/priority rejects an unknown level and applies a valid one", async () => {
    const bad = interaction("priority", { level: "bogus" });
    await handleCommand(ctx(), bad.i);
    expect(core.updateTicket).not.toHaveBeenCalled();
    const good = interaction("priority", { level: "HIGH" });
    await handleCommand(ctx(), good.i);
    expect(core.updateTicket).toHaveBeenCalledWith(expect.anything(), "t1", { priority: "HIGH" });
  });

  it("/assign explains when the target has no linked account", async () => {
    db.prisma.user.findUnique
      .mockResolvedValueOnce({ id: "u1", alias: null })
      .mockResolvedValueOnce(null);
    const { i, calls } = interaction("assign", { user: { id: "d2" } });
    await handleCommand(ctx(), i);
    expect(core.assignTicket).not.toHaveBeenCalled();
    expect(JSON.stringify(calls.editReply)).toContain("no linked OpenModmail account");
  });

  it("turns a permission error into a safe message", async () => {
    core.closeTicket.mockRejectedValueOnce(new core.AppError("forbidden", "nope"));
    const { i, calls } = interaction("close");
    await handleCommand(ctx(), i);
    expect(JSON.stringify(calls.editReply)).toContain("don't have permission");
  });
});

describe("staff channel replies", () => {
  const message = (over = {}) => ({
    id: "m1",
    channelId: "c1",
    content: "hello customer",
    member: { id: "d1", displayName: "Mod", guild: { id: "g1" }, roles: { cache: new Map() } },
    attachments: new Map([
      ["a", { url: "https://x/y.png", name: "y.png", contentType: "image/png", size: 5 }],
    ]),
    react: vi.fn(async () => undefined),
    reply: vi.fn(async () => ({ delete: vi.fn(async () => undefined) })),
    ...over,
  });

  it("ignores channels that are not tickets", async () => {
    core.findTicketByChannel.mockResolvedValue(null);
    expect(await handleStaffMessage(ctx(), message() as never)).toBe(false);
    expect(core.postStaffMessage).not.toHaveBeenCalled();
  });

  it("posts the reply with a stable idempotency key and attachments", async () => {
    expect(await handleStaffMessage(ctx(), message() as never)).toBe(true);
    expect(core.postStaffMessage).toHaveBeenCalledWith(
      expect.objectContaining({ alias: "Support Team" }),
      "t1",
      expect.objectContaining({
        source: "DISCORD",
        idempotencyKey: "discord:m1",
        attachments: [expect.objectContaining({ filename: "y.png" })],
      }),
    );
  });

  it("reacts with a cross and explains when the reply is rejected", async () => {
    core.postStaffMessage.mockRejectedValueOnce(new core.AppError("forbidden", "x"));
    const m = message();
    await handleStaffMessage(ctx(), m as never);
    expect(m.react).toHaveBeenCalledWith("❌");
    expect(m.reply).toHaveBeenCalled();
  });
});

describe("ticket channels", () => {
  function guild() {
    const create = vi.fn(async (o: { name: string }) => ({ id: "ch9", name: o.name }));
    return {
      create,
      g: {
        id: "g1",
        members: { me: { id: "bot" } },
        roles: { cache: new Map([["r-staff", {}]]) },
        channels: { create, cache: new Map([["cat1", {}]]) },
      },
    };
  }

  it("creates modmail-<n> under the category, hidden from @everyone and open to staff roles", async () => {
    const { create, g } = guild();
    db.prisma.guildLink.findMany.mockResolvedValue([
      {
        guildId: "g1",
        ticketCategoryId: "cat1",
        roleMappings: { "r-staff": "STAFF", "r-gone": "STAFF" },
        deliveryMode: "CHANNEL",
        channelNameTemplate: "modmail-{number}",
      },
    ]);
    const ch = await createTicketChannel(ctx({ guilds: { cache: new Map([["g1", g]]) } }), "t1", 7);
    expect(ch?.id).toBe("ch9");
    const arg = create.mock.calls[0]![0] as {
      name: string;
      type: number;
      parent: string;
      permissionOverwrites: { id: string; allow?: bigint[]; deny?: bigint[] }[];
    };
    expect(arg.name).toBe("modmail-7");
    expect(arg.type).toBe(ChannelType.GuildText);
    expect(arg.parent).toBe("cat1");
    expect(arg.permissionOverwrites.find((o) => o.id === "g1")?.deny).toContain(
      PermissionFlagsBits.ViewChannel,
    );
    const ids = arg.permissionOverwrites.map((o) => o.id);
    expect(ids).toContain("r-staff");
    expect(ids).not.toContain("r-gone"); // roles that no longer exist are skipped
    expect(core.setTicketChannel).toHaveBeenCalledWith("t1", "g1", "ch9");
  });

  it("returns null when no linked guild is available", async () => {
    db.prisma.guildLink.findMany.mockResolvedValue([]);
    expect(await createTicketChannel(ctx({ guilds: { cache: new Map() } }), "t1", 1)).toBeNull();
  });

  it("names the channel from the server's template", async () => {
    const { create, g } = guild();
    db.prisma.guildLink.findMany.mockResolvedValue([
      {
        guildId: "g1",
        roleMappings: {},
        deliveryMode: "CHANNEL",
        channelNameTemplate: "help-{user}-{number}",
      },
    ]);
    await createTicketChannel(ctx({ guilds: { cache: new Map([["g1", g]]) } }), "t1", 7, "Sam Q.");
    expect((create.mock.calls[0]![0] as { name: string }).name).toBe("help-sam-q-7");
  });

  it("opens nothing in Discord when the server answers from the website only", async () => {
    const { create, g } = guild();
    db.prisma.guildLink.findMany.mockResolvedValue([
      {
        guildId: "g1",
        roleMappings: {},
        deliveryMode: "WEBSITE",
        channelNameTemplate: "modmail-{number}",
      },
    ]);
    const out = await createTicketChannel(
      ctx({ guilds: { cache: new Map([["g1", g]]) } }),
      "t1",
      7,
    );
    expect(out).toBeNull();
    expect(create).not.toHaveBeenCalled();
    expect(core.setTicketChannel).not.toHaveBeenCalled();
  });

  it("opens a public thread under the chosen channel in thread mode", async () => {
    const threadsCreate = vi.fn(async (o: { name: string }) => ({ id: "th1", name: o.name }));
    const { g } = guild();
    const fetch = vi.fn(async () => ({
      type: ChannelType.GuildText,
      threads: { create: threadsCreate },
      guild: { roles: { everyone: {} } },
      permissionsFor: () => ({ has: () => false }),
    }));
    const gg = { ...g, channels: { ...g.channels, fetch } };
    db.prisma.guildLink.findMany.mockResolvedValue([
      {
        guildId: "g1",
        roleMappings: {},
        deliveryMode: "THREAD",
        threadParentId: "p1",
        channelNameTemplate: "modmail-{number}",
      },
    ]);
    const out = await createTicketChannel(
      ctx({ guilds: { cache: new Map([["g1", gg]]) } }),
      "t1",
      7,
    );
    expect(out?.id).toBe("th1");
    expect(fetch).toHaveBeenCalledWith("p1");
    expect(threadsCreate.mock.calls[0]![0]).toMatchObject({
      name: "modmail-7",
      type: ChannelType.PublicThread,
    });
    expect(core.setTicketChannel).toHaveBeenCalledWith("t1", "g1", "th1");
  });

  it("refuses thread mode when @everyone can see the parent channel", async () => {
    const threadsCreate = vi.fn();
    const { g } = guild();
    const fetch = vi.fn(async () => ({
      type: ChannelType.GuildText,
      threads: { create: threadsCreate },
      guild: { roles: { everyone: {} } },
      permissionsFor: () => ({ has: () => true }),
    }));
    const gg = { ...g, roles: { ...g.roles, everyone: {} }, channels: { ...g.channels, fetch } };
    db.prisma.guildLink.findMany.mockResolvedValue([
      {
        guildId: "g1",
        roleMappings: {},
        deliveryMode: "THREAD",
        threadParentId: "p1",
        channelNameTemplate: "modmail-{number}",
      },
    ]);
    expect(
      await createTicketChannel(ctx({ guilds: { cache: new Map([["g1", gg]]) } }), "t1", 7),
    ).toBeNull();
    expect(threadsCreate).not.toHaveBeenCalled();
  });

  it("flags a thread whose parent is public or unknown", () => {
    const parent = (everyoneSees: boolean) => ({
      type: ChannelType.GuildText,
      guild: { roles: { everyone: {} } },
      permissionsFor: () => ({ has: () => everyoneSees }),
    });
    const thread = (p: unknown) => ({ type: ChannelType.PublicThread, parent: p });
    expect(isExposedThread(thread(parent(false)) as never)).toBe(false);
    expect(isExposedThread(thread(parent(true)) as never)).toBe(true);
    expect(isExposedThread(thread(null) as never)).toBe(true);
    expect(isExposedThread({ type: ChannelType.GuildText } as never)).toBe(false);
  });

  it("opens nothing in thread mode when the parent channel is missing", async () => {
    const { g } = guild();
    const gg = { ...g, channels: { ...g.channels, fetch: vi.fn(async () => null) } };
    db.prisma.guildLink.findMany.mockResolvedValue([
      {
        guildId: "g1",
        roleMappings: {},
        deliveryMode: "THREAD",
        threadParentId: "gone",
        channelNameTemplate: "modmail-{number}",
      },
    ]);
    expect(
      await createTicketChannel(ctx({ guilds: { cache: new Map([["g1", gg]]) } }), "t1", 7),
    ).toBeNull();
  });

  it("closing removes SendMessages for staff roles and renames; reopening restores both", async () => {
    db.prisma.guildLink.findUnique.mockResolvedValue({ roleMappings: { "r-staff": "STAFF" } });
    const edit = vi.fn(async () => undefined);
    const setName = vi.fn(async (...args: [string]) => void args);
    const ch = {
      type: ChannelType.GuildText,
      guild: { id: "g1", roles: { cache: new Map([["r-staff", {}]]) } },
      permissionOverwrites: { edit },
      setName,
    };
    await setChannelClosed(ch as never, 7, true);
    expect(edit).toHaveBeenCalledWith("r-staff", { SendMessages: false });
    expect(setName.mock.calls[0]![0]).not.toBe("modmail-7");
    await setChannelClosed(ch as never, 7, false);
    expect(edit).toHaveBeenLastCalledWith("r-staff", { SendMessages: true });
    expect(setName).toHaveBeenLastCalledWith("modmail-7");
  });

  it("closing a thread renames, locks and archives it; reopening undoes that", async () => {
    db.prisma.guildLink.findUnique.mockResolvedValue({
      closedNameTemplate: "done-{number}",
      channelNameTemplate: "modmail-{number}",
    });
    const calls: string[] = [];
    const th = {
      type: ChannelType.PublicThread,
      guild: { id: "g1", roles: { cache: new Map() } },
      setName: vi.fn(async (n: string) => void calls.push(`name:${n}`)),
      setLocked: vi.fn(async (v: boolean) => void calls.push(`lock:${v}`)),
      setArchived: vi.fn(async (v: boolean) => void calls.push(`archive:${v}`)),
    };
    await setChannelClosed(th as never, 7, true);
    expect(calls).toEqual(["name:done-7", "lock:true", "archive:true"]);
    calls.length = 0;
    await setChannelClosed(th as never, 7, false);
    expect(calls).toEqual(["archive:false", "lock:false", "name:modmail-7"]);
  });
});

describe("bot status (RPC)", () => {
  it("sets a custom status with live placeholders", async () => {
    db.prisma.workspace.findUnique.mockResolvedValue({
      settings: { botStatus: { state: "dnd", activity: "custom", text: "{open} open · DM me" } },
    });
    const setPresence = vi.fn();
    await applyStatus(
      ctx({
        isReady: () => true,
        guilds: { cache: new Map([["g1", {}]]) },
        user: { setPresence },
      }),
    );
    expect(setPresence).toHaveBeenCalledWith({
      status: "dnd",
      activities: [{ name: "Custom Status", type: ActivityType.Custom, state: "4 open · DM me" }],
    });
  });

  it("clears the activity when the text is empty and does nothing before ready", async () => {
    db.prisma.workspace.findUnique.mockResolvedValue({
      settings: { botStatus: { state: "online", activity: "playing", text: "" } },
    });
    const setPresence = vi.fn();
    const client = { isReady: () => true, guilds: { cache: new Map() }, user: { setPresence } };
    await applyStatus(ctx(client));
    expect(setPresence.mock.calls[0]![0].activities).toEqual([]);
    setPresence.mockClear();
    await applyStatus(ctx({ ...client, isReady: () => false }));
    expect(setPresence).not.toHaveBeenCalled();
  });
});
