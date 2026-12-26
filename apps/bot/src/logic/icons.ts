/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

/** Application emojis by short name ("note" for om_note). Empty until the bot has uploaded them. */
let emojis = new Map<string, string>();

export function setIcons(next: ReadonlyMap<string, string>): void {
  emojis = new Map(next);
}

/** The emoji markup for an icon, or an empty string while it is not available. */
export function icon(name: string): string {
  return emojis.get(name) ?? "";
}

/** "<icon> text", or just the text while the icon is not available. */
export function withIcon(name: string, text: string): string {
  const i = icon(name);
  return i ? `${i} ${text}` : text;
}
