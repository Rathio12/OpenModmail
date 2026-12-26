/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */
/** Personal page background: validation, readability, and applying it to the document. */
/** Quick replies: short canned answers kept per user in their preferences. */
export const MAX_QUICK_REPLIES = 8;
export const MAX_QUICK_REPLY_LENGTH = 300;

export const DEFAULT_QUICK_REPLIES = [
  "Thanks, we are looking into it.",
  "Can you send a screenshot of your settings?",
  "This is fixed now. Can you check again?",
];

/** The user's own list, or the defaults when they have never saved one. */
export const quickRepliesFor = (saved: string[] | undefined): string[] =>
  saved ?? DEFAULT_QUICK_REPLIES;

/** One reply per line; blank lines and duplicates dropped; trimmed to the limits. */
export function parseQuickReplies(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const v = line.trim().slice(0, MAX_QUICK_REPLY_LENGTH);
    if (!v || seen.has(v)) continue;
    seen.add(v);
    out.push(v);
    if (out.length === MAX_QUICK_REPLIES) break;
  }
  return out;
}

/** Add a quick reply to what is already typed, with one space between. */
export const appendReply = (current: string, reply: string, max = 4000): string =>
  (current.trim() ? `${current.trimEnd()} ${reply}` : reply).slice(0, max);
