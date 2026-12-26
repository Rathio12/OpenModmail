/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { PERMISSIONS } from "@openmodmail/permissions";
import type {
  AppNotification,
  AuditEntry,
  Category,
  CustomerListItem,
  Message,
  Role,
  StaffMember,
  Team,
  Ticket,
  TicketEvent,
} from "../api/types";
import type { TicketPriority, TicketStatus } from "@openmodmail/shared";

/** Sample data for the public demo. Everything lives in memory and resets on reload. */

const NOW = Date.now();
const ago = (minutes: number): string => new Date(NOW - minutes * 60_000).toISOString();

export const WORKSPACE = { id: "w1", name: "Pixel Harbor", slug: "pixel-harbor" };

export const ME = {
  id: "u1",
  email: "demo@example.com",
  displayName: "Visitor",
  avatarUrl: null,
  discordLinked: false,
  discordUsername: null,
  alias: null,
  preferences: {},
};

export const ROLES: Role[] = [
  ["r-owner", "Owner", "OWNER", 1],
  ["r-admin", "Admin", "ADMIN", 1],
  ["r-staff", "Staff", "STAFF", 2],
  ["r-viewer", "Viewer", "VIEWER", 0],
].map(([id, name, systemKey, n]) => ({
  id: id as string,
  workspaceId: "w1",
  name: name as string,
  systemKey: systemKey as string,
  permissions: [...PERMISSIONS],
  createdAt: ago(60 * 24 * 90),
  _count: { memberships: n as number },
}));

export const CATEGORIES: Category[] = [
  { id: "cat-support", name: "Support", description: "Help with the server", formFields: [] },
  { id: "cat-reports", name: "Reports", description: "Report a member", formFields: [] },
  { id: "cat-partners", name: "Partnerships", description: "Work with us", formFields: [] },
].map((c) => ({ ...c, workspaceId: "w1" }));

export const TEAMS: Team[] = [
  {
    id: "team-mods",
    workspaceId: "w1",
    name: "Moderators",
    description: "Day to day modmail",
    _count: { memberships: 2, tickets: 4 },
  },
];

const person = (id: string, name: string, role: Role, open: number): StaffMember => ({
  id: "m-" + id,
  userId: id,
  roleId: role.id,
  teamId: "team-mods",
  createdAt: ago(60 * 24 * 60),
  user: {
    id,
    displayName: name,
    email: null,
    avatarUrl: null,
    discordId: null,
    discordUsername: name.toLowerCase(),
    alias: null,
    lastSeenAt: ago(3),
    isActive: true,
  },
  role: { id: role.id, name: role.name, systemKey: role.systemKey, permissions: role.permissions },
  team: { id: "team-mods", name: "Moderators" },
  openTickets: open,
});
export const STAFF: StaffMember[] = [
  person("u1", "Visitor", ROLES[0]!, 3),
  person("u2", "Mika", ROLES[2]!, 2),
  person("u3", "Rowan", ROLES[2]!, 1),
];

const customer = (id: string, username: string) => ({
  id,
  username,
  discordId: String(100000000000000000n + BigInt(id.replace(/\D/g, "") || "1")),
  avatarUrl: null,
});
const C = {
  kira: customer("c1", "kira_x"),
  paul: customer("c2", "pixelpaul"),
  nova: customer("c3", "studio_nova"),
  sam: customer("c4", "sam.q"),
  lena: customer("c5", "lena_draws"),
  mochi: customer("c6", "mochi"),
};

export const CUSTOMERS: CustomerListItem[] = Object.values(C).map((c) => ({
  ...c,
  workspaceId: "w1",
  notes: "",
  blocked: false,
  createdAt: ago(60 * 24 * 30),
  _count: { tickets: 1 },
}));

interface Seed {
  number: number;
  subject: string;
  customer: keyof typeof C;
  status: TicketStatus;
  priority: TicketPriority;
  category: string | null;
  assignee: string | null;
  opened: number;
  thread: Array<["c" | "s" | "n", string, number]>;
}

const SEEDS: Seed[] = [
  {
    number: 218,
    subject: "Cannot see the art channels",
    customer: "kira",
    status: "OPEN",
    priority: "HIGH",
    category: "cat-support",
    assignee: null,
    opened: 40,
    thread: [
      [
        "c",
        "Hi, I got the Artist role yesterday but the art channels are still hidden for me.",
        40,
      ],
      ["c", "I tried restarting Discord, no change.", 14],
    ],
  },
  {
    number: 217,
    subject: "Report a member",
    customer: "paul",
    status: "OPEN",
    priority: "URGENT",
    category: "cat-reports",
    assignee: null,
    opened: 95,
    thread: [
      ["c", "Someone is DMing members links to a fake giveaway. Username is gift_bot22.", 95],
      ["c", "They did it again about ten minutes ago.", 38],
    ],
  },
  {
    number: 216,
    subject: "Partnership request",
    customer: "nova",
    status: "OPEN",
    priority: "NORMAL",
    category: "cat-partners",
    assignee: null,
    opened: 300,
    thread: [
      [
        "c",
        "We run a 4k member illustration community and would like to do a collab event with you.",
        300,
      ],
    ],
  },
  {
    number: 215,
    subject: "Ban appeal",
    customer: "sam",
    status: "PENDING",
    priority: "NORMAL",
    category: "cat-reports",
    assignee: "u2",
    opened: 60 * 20,
    thread: [
      [
        "c",
        "I was banned for spam last week. I was hacked and have secured my account now.",
        60 * 20,
      ],
      ["s", "Thanks for the details. We are checking the logs and will answer today.", 60 * 18],
      [
        "n",
        "Logs show 40 messages in 2 minutes, consistent with a hacked account. Fine to unban.",
        60 * 17,
      ],
    ],
  },
  {
    number: 214,
    subject: "Role not updating after boost",
    customer: "lena",
    status: "WAITING_FOR_USER",
    priority: "LOW",
    category: "cat-support",
    assignee: "u1",
    opened: 60 * 30,
    thread: [
      ["c", "I boosted the server but still have no booster role.", 60 * 30],
      ["s", "Can you send a screenshot of your settings?", 60 * 29],
    ],
  },
  {
    number: 213,
    subject: "Question about events",
    customer: "mochi",
    status: "CLOSED",
    priority: "LOW",
    category: "cat-support",
    assignee: "u3",
    opened: 60 * 50,
    thread: [
      ["c", "When is the next community night?", 60 * 50],
      ["s", "Friday at 19:00 UTC, in the events channel.", 60 * 49],
      ["c", "Perfect, thank you!", 60 * 48],
    ],
  },
];

const staffById = Object.fromEntries(STAFF.map((s) => [s.userId, s.user]));

export interface DemoState {
  tickets: Ticket[];
  messages: Map<string, Message[]>;
  events: Map<string, TicketEvent[]>;
  notifications: AppNotification[];
  audit: AuditEntry[];
  seq: number;
}

export function seedState(): DemoState {
  const tickets: Ticket[] = [];
  const messages = new Map<string, Message[]>();
  const events = new Map<string, TicketEvent[]>();
  let seq = 1;
  for (const s of SEEDS) {
    const id = "t" + s.number;
    const cust = C[s.customer];
    const a = s.assignee ? staffById[s.assignee] : null;
    const last = s.thread[s.thread.length - 1]![2];
    tickets.push({
      id,
      number: s.number,
      workspaceId: "w1",
      customerId: cust.id,
      categoryId: s.category,
      subject: s.subject,
      status: s.status,
      priority: s.priority,
      assigneeId: s.assignee,
      teamId: null,
      tags: [],
      formData: {},
      guildId: "g1",
      discordChannelId: null,
      firstResponseAt: s.thread.some(([k]) => k === "s") ? ago(s.opened - 5) : null,
      closedAt: s.status === "CLOSED" ? ago(last) : null,
      lastMessageAt: ago(last),
      createdAt: ago(s.opened),
      updatedAt: ago(last),
      customer: cust,
      assignee: a ? { id: a.id, displayName: a.displayName, avatarUrl: null } : null,
      category: CATEGORIES.find((c) => c.id === s.category)
        ? { id: s.category!, name: CATEGORIES.find((c) => c.id === s.category)!.name }
        : null,
      team: null,
    });
    messages.set(
      id,
      s.thread.map(([kind, text, minutes]) => {
        const isCustomer = kind === "c";
        const staff = staffById[s.assignee ?? "u1"]!;
        return {
          id: "m" + seq++,
          ticketId: id,
          authorType: isCustomer ? "CUSTOMER" : "STAFF",
          authorUserId: isCustomer ? null : staff.id,
          authorCustomerId: isCustomer ? cust.id : null,
          authorApiKeyId: null,
          authorName: isCustomer ? cust.username : staff.displayName,
          publicName: isCustomer ? null : staff.displayName,
          content: text,
          source: isCustomer ? "DISCORD" : "DASHBOARD",
          isInternal: kind === "n",
          deliveryStatus: isCustomer ? "NOT_APPLICABLE" : "DELIVERED",
          deliveryAttempts: 1,
          lastError: null,
          createdAt: ago(minutes),
          attachments: [],
          authorUser: isCustomer
            ? null
            : { id: staff.id, displayName: staff.displayName, avatarUrl: null },
          authorCustomer: isCustomer
            ? { id: cust.id, username: cust.username, avatarUrl: null }
            : null,
        } satisfies Message;
      }),
    );
    events.set(id, [
      {
        id: "e" + seq++,
        ticketId: id,
        actorType: "CUSTOMER",
        actorId: null,
        type: "created",
        data: {},
        createdAt: ago(s.opened),
      },
    ]);
  }
  return {
    tickets,
    messages,
    events,
    seq,
    notifications: [
      {
        id: "n1",
        userId: "u1",
        type: "ticket_created",
        title: "New thread #218",
        body: "Cannot see the art channels",
        data: { ticketId: "t218" },
        readAt: null,
        createdAt: ago(40),
      },
      {
        id: "n2",
        userId: "u1",
        type: "ticket_created",
        title: "New thread #217",
        body: "Report a member",
        data: { ticketId: "t217" },
        readAt: null,
        createdAt: ago(95),
      },
    ],
    audit: [
      {
        id: "a1",
        workspaceId: "w1",
        actorType: "USER",
        actorId: "u1",
        action: "guild.updated",
        target: "g1",
        data: {},
        createdAt: ago(60 * 5),
      },
      {
        id: "a2",
        workspaceId: "w1",
        actorType: "USER",
        actorId: "u1",
        action: "role.created",
        target: "r-staff",
        data: {},
        createdAt: ago(60 * 26),
      },
    ],
  };
}

export const PERMS = [...PERMISSIONS];
