/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

export interface ThreadInfoInput {
  number: number;
  subject: string;
  status: string;
  priority: string;
  tags: readonly string[];
  createdAt: Date;
  customer: { username: string };
  assignee: { displayName: string } | null;
  category: { name: string } | null;
  team: { name: string } | null;
}

const label = (v: string): string => v.toLowerCase().replace(/_/g, " ");

/** Where this thread opens in the dashboard. */
export function threadLink(appUrl: string, ticketId: string): string {
  return `${appUrl.replace(/\/+$/, "")}/inbox/${ticketId}`;
}

/** The text of /info: the facts staff ask for most, plus a link for everything else. */
export function formatThreadInfo(t: ThreadInfoInput, link: string): string {
  return [
    `**#${t.number}** ${t.subject}`,
    `Customer: ${t.customer.username}`,
    `Status: ${label(t.status)} · Priority: ${label(t.priority)}`,
    `Assigned to: ${t.assignee?.displayName ?? "nobody"}${t.team ? ` (team ${t.team.name})` : ""}`,
    `Category: ${t.category?.name ?? "none"}`,
    `Tags: ${t.tags.length ? t.tags.join(", ") : "none"}`,
    `Opened: <t:${Math.floor(t.createdAt.getTime() / 1000)}:R>`,
    `More in the dashboard: ${link}`,
  ].join("\n");
}

/** Add or remove one tag, keeping the same cleaning the dashboard applies (trimmed, lowercase). */
export function changeTags(
  current: readonly string[],
  action: "add" | "remove",
  tag: string,
): string[] {
  const t = tag.trim().toLowerCase();
  const rest = current.filter((x) => x !== t);
  return action === "add" ? [...rest, t] : rest;
}
