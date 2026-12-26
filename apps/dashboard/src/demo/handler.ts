/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { ApiError } from "../api/client";
import type { Message, Overview, Ticket, TicketListItem, Trends } from "../api/types";
import {
  CATEGORIES,
  CUSTOMERS,
  ME,
  PERMS,
  ROLES,
  STAFF,
  TEAMS,
  WORKSPACE,
  seedState,
  type DemoState,
} from "./data";

type Query = Record<string, unknown> | undefined;
const state: DemoState = seedState();

const page = <T>(items: T[], q: Query) => {
  const pageSize = Number(q?.pageSize ?? 25);
  const p = Number(q?.page ?? 1);
  return {
    items: items.slice((p - 1) * pageSize, p * pageSize),
    total: items.length,
    page: p,
    pageSize,
  };
};

function listItem(t: Ticket): TicketListItem {
  const msgs = state.messages.get(t.id) ?? [];
  const last = msgs[msgs.length - 1];
  return {
    ...t,
    lastMessage: last
      ? { content: last.content, authorType: last.authorType, isInternal: last.isInternal }
      : null,
    unread: last?.authorType === "CUSTOMER" && t.status !== "CLOSED",
  };
}

function find(id: string): Ticket {
  const t = state.tickets.find((x) => x.id === id);
  if (!t) throw new ApiError(404, "not_found", "Thread not found");
  return t;
}

function touch(
  t: Ticket,
  patch: Partial<Ticket>,
  event: string,
  data: Record<string, unknown> = {},
) {
  Object.assign(t, patch, { updatedAt: new Date().toISOString() });
  const list = state.events.get(t.id) ?? [];
  list.push({
    id: "e" + state.seq++,
    ticketId: t.id,
    actorType: "USER",
    actorId: ME.id,
    type: event,
    data,
    createdAt: new Date().toISOString(),
  });
  state.events.set(t.id, list);
  return t;
}

function series(days: number, f: (i: number) => number) {
  return Array.from({ length: days }, (_, i) => ({
    day: new Date(Date.now() - (days - 1 - i) * 864e5).toISOString().slice(0, 10),
    value: f(i),
  }));
}

function overview(): Overview {
  const by = (s: string) => state.tickets.filter((t) => t.status === s).length;
  const active = state.tickets.filter((t) => t.status !== "CLOSED" && t.status !== "RESOLVED");
  return {
    open: by("OPEN"),
    pending: by("PENDING"),
    waitingForUser: by("WAITING_FOR_USER"),
    resolved: by("RESOLVED"),
    closed: by("CLOSED"),
    unassigned: active.filter((t) => !t.assigneeId).length,
    avgFirstResponseMs: 5_400_000,
    recentActivity: [...state.events.values()]
      .flat()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6)
      .map((e) => ({
        ...e,
        ticket: {
          id: e.ticketId,
          number: find(e.ticketId).number,
          subject: find(e.ticketId).subject,
        },
      })),
    staffActivity: [
      { userId: "u1", name: "Visitor", messages: 42 },
      { userId: "u2", name: "Mika", messages: 25 },
      { userId: "u3", name: "Rowan", messages: 11 },
    ],
  };
}

function trends(days: number): Trends {
  return {
    days,
    created: series(days, (i) => 3 + ((i * 7) % 9)),
    closed: series(days, (i) => 2 + ((i * 5) % 7)),
    responseMs: series(days, (i) => 3_000_000 + ((i * 13) % 10) * 400_000),
    resolutionMs: series(days, (i) => 20_000_000 + ((i * 11) % 8) * 3_000_000),
    workload: STAFF.map((s) => ({ name: s.user.displayName, open: s.openTickets })),
    categories: CATEGORIES.map((c, i) => ({ name: c.name, count: 40 - i * 13 })),
  };
}

function route(
  method: string,
  path: string,
  q: Query,
  body: Record<string, unknown> | undefined,
): unknown {
  const seg = path.split("/").filter(Boolean);
  const [a, b, c] = seg;
  if (a === "auth") {
    if (b === "me")
      return {
        user: ME,
        workspace: WORKSPACE,
        role: { id: ROLES[0]!.id, name: "Owner", systemKey: "OWNER" },
        permissions: PERMS,
        csrfToken: "demo",
        sessionId: "demo",
      };
    if (b === "config")
      return { registrationEnabled: false, discordEnabled: false, setupRequired: false };
    if (b === "preferences" && method === "PATCH") {
      ME.preferences = { ...ME.preferences, ...(body ?? {}) };
      return { preferences: ME.preferences };
    }
    if (b === "sessions") return [];
    return { ok: true };
  }
  if (a === "tickets") {
    if (!b) {
      let rows = [...state.tickets];
      const st = typeof q?.status === "string" ? q.status.split(",") : [];
      if (st.length) rows = rows.filter((t) => st.includes(t.status));
      if (q?.assignee === "unassigned") rows = rows.filter((t) => !t.assigneeId);
      else if (q?.assignee === "me") rows = rows.filter((t) => t.assigneeId === ME.id);
      else if (typeof q?.assignee === "string")
        rows = rows.filter((t) => t.assigneeId === q.assignee);
      if (q?.priority) rows = rows.filter((t) => t.priority === q.priority);
      if (q?.categoryId) rows = rows.filter((t) => t.categoryId === q.categoryId);
      if (q?.customerId) rows = rows.filter((t) => t.customerId === q.customerId);
      if (typeof q?.q === "string" && q.q) {
        const n = q.q.toLowerCase();
        rows = rows.filter(
          (t) =>
            t.subject.toLowerCase().includes(n) ||
            t.customer.username.toLowerCase().includes(n) ||
            String(t.number) === n.replace("#", ""),
        );
      }
      rows.sort((x, y) => y.lastMessageAt.localeCompare(x.lastMessageAt));
      return page(rows.map(listItem), q);
    }
    const t = find(b);
    if (!c) {
      if (method === "PATCH") return touch(t, body as Partial<Ticket>, "updated", body ?? {});
      return t;
    }
    if (c === "messages") return state.messages.get(t.id) ?? [];
    if (c === "events") return state.events.get(t.id) ?? [];
    if (c === "read") return { ok: true };
    if (c === "reply") {
      const text = String(body?.content ?? "").trim();
      const internal = body?.internal === true;
      const msg: Message = {
        id: "m" + state.seq++,
        ticketId: t.id,
        authorType: "STAFF",
        authorUserId: ME.id,
        authorCustomerId: null,
        authorApiKeyId: null,
        authorName: ME.displayName,
        publicName: ME.displayName,
        content: text,
        source: "DASHBOARD",
        isInternal: internal,
        deliveryStatus: internal ? "NOT_APPLICABLE" : "DELIVERED",
        deliveryAttempts: 1,
        lastError: null,
        createdAt: new Date().toISOString(),
        attachments: [],
        authorUser: { id: ME.id, displayName: ME.displayName, avatarUrl: null },
        authorCustomer: null,
      };
      state.messages.set(t.id, [...(state.messages.get(t.id) ?? []), msg]);
      if (!internal)
        touch(
          t,
          {
            lastMessageAt: msg.createdAt,
            status: "WAITING_FOR_USER",
            firstResponseAt: t.firstResponseAt ?? msg.createdAt,
          },
          "staff_replied",
        );
      return msg;
    }
    const me = { id: ME.id, displayName: ME.displayName, avatarUrl: null };
    if (c === "claim")
      return touch(t, { assigneeId: ME.id, assignee: me }, "assigned", { userId: ME.id });
    if (c === "unclaim")
      return touch(t, { assigneeId: null, assignee: null }, "assigned", { userId: null });
    if (c === "assign") {
      const u = STAFF.find((s) => s.userId === body?.userId)?.user;
      return touch(
        t,
        {
          assigneeId: u?.id ?? null,
          assignee: u ? { id: u.id, displayName: u.displayName, avatarUrl: null } : null,
        },
        "assigned",
        { userId: u?.id ?? null },
      );
    }
    if (c === "close")
      return touch(t, { status: "CLOSED", closedAt: new Date().toISOString() }, "closed");
    if (c === "reopen")
      return touch(t, { status: "OPEN", closedAt: null }, "reopened", { status: "OPEN" });
  }
  if (a === "analytics") return b === "trends" ? trends(Number(q?.days ?? 30)) : overview();
  if (a === "customers") {
    if (!b) return page(CUSTOMERS, q);
    const cu = CUSTOMERS.find((x) => x.id === b);
    if (!cu) throw new ApiError(404, "not_found", "Customer not found");
    return { ...cu, tickets: state.tickets.filter((t) => t.customerId === b) };
  }
  if (a === "staff") return STAFF;
  if (a === "teams") return TEAMS;
  if (a === "roles") return { roles: ROLES, allPermissions: PERMS };
  if (a === "categories") return CATEGORIES;
  if (a === "notifications") {
    if (b === "read") {
      state.notifications.forEach((n) => (n.readAt = n.readAt ?? new Date().toISOString()));
      return { ok: true };
    }
    return state.notifications;
  }
  if (a === "audit") return page(state.audit, q);
  if (a === "settings")
    return {
      ...WORKSPACE,
      settings: {
        autoCloseDays: 7,
        retentionDays: 365,
        welcomeMessage: "Thanks for writing in. A moderator will answer soon.",
        closeMessage: "Your thread has been closed. Reply to open a new one.",
      },
    };
  if (a === "integrations")
    return {
      integrations: [
        {
          type: "discord",
          status: "CONNECTED",
          lastError: null,
          updatedAt: new Date().toISOString(),
        },
      ],
      guilds: [
        {
          id: "g1",
          guildId: "123456789012345678",
          guildName: "Pixel Harbor",
          ticketCategoryId: null,
          deliveryMode: "CHANNEL",
          threadParentId: null,
          channelNameTemplate: "modmail-{number}",
          closedNameTemplate: "closed-{number}",
          roleMappings: {},
        },
      ],
      catalog: [],
      apiKeys: 1,
      webhooks: 1,
      discordConfigured: true,
    };
  if (a === "api-keys") return [];
  if (a === "webhooks") return b ? [] : { webhooks: [], events: [] };
  if (a === "guilds") return { ok: true };
  throw new ApiError(404, "not_found", "Not part of the demo");
}

/** Answers API calls from memory so the dashboard runs with no server. Writes change this session only. */
export async function demoRequest<T>(
  method: string,
  path: string,
  query: Query,
  body: unknown,
): Promise<T> {
  await new Promise((r) => setTimeout(r, 60));
  return structuredClone(
    route(method, path, query, body as Record<string, unknown> | undefined),
  ) as T;
}
