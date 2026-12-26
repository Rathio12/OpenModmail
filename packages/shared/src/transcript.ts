/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

export interface TranscriptMessage {
  createdAt: string | Date;
  author: string;
  content: string;
  internal: boolean;
  attachments: string[];
}

export interface TranscriptInput {
  number: number;
  subject: string;
  customer: string;
  status: string;
  openedAt: string | Date;
  messages: TranscriptMessage[];
}

const stamp = (d: string | Date) =>
  new Date(d).toISOString().replace("T", " ").slice(0, 16) + " UTC";

/** Plain-text copy of a thread. Internal notes are marked so they are not mistaken for replies. */
export function formatTranscript(t: TranscriptInput): string {
  const lines = [
    `Thread #${t.number}: ${t.subject}`,
    `Customer: ${t.customer}`,
    `Status: ${t.status}`,
    `Opened: ${stamp(t.openedAt)}`,
    "",
  ];
  for (const m of t.messages) {
    lines.push(`[${stamp(m.createdAt)}] ${m.author}${m.internal ? " (internal note)" : ""}`);
    if (m.content) lines.push(m.content);
    for (const a of m.attachments) lines.push(`Attachment: ${a}`);
    lines.push("");
  }
  return lines.join("\n");
}
