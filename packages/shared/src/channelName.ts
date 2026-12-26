/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */
/** How a linked Discord server shows a modmail thread. */
export const DELIVERY_MODES = ["CHANNEL", "THREAD", "WEBSITE"] as const;
export type DeliveryMode = (typeof DELIVERY_MODES)[number];

export const DEFAULT_CHANNEL_TEMPLATE = "modmail-{number}";
export const DEFAULT_CLOSED_TEMPLATE = "closed-{number}";
export const MAX_TEMPLATE_LENGTH = 60;

const KNOWN = new Set(["number", "user"]);

/**
 * A name template is plain text with {number} (required, so names stay unique) and {user}.
 * Returns an error message, or null when the template is fine.
 */
export function templateError(template: string): string | null {
  if (template.length === 0 || template.length > MAX_TEMPLATE_LENGTH)
    return `Use 1 to ${MAX_TEMPLATE_LENGTH} characters`;
  if (!template.includes("{number}")) return "Include {number} so every name is unique";
  for (const m of template.matchAll(/\{([^}]*)\}/g)) {
    if (!KNOWN.has(m[1] ?? "")) return `Unknown placeholder {${m[1]}}. Use {number} or {user}`;
  }
  if (/[{}]/.test(template.replace(/\{(number|user)\}/g, ""))) return "Unbalanced braces";
  return null;
}

/** Discord channel names: lowercase letters, digits, - and _. Everything else becomes a dash. */
export function slugForDiscord(text: string): string {
  const cleaned = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
  // One pass: any run of other characters or dashes becomes a single dash, and none lead or trail.
  let out = "";
  let pendingDash = false;
  for (const ch of cleaned) {
    if (/[a-z0-9_]/.test(ch)) {
      if (pendingDash && out) out += "-";
      pendingDash = false;
      out += ch;
    } else {
      pendingDash = true;
    }
  }
  return out;
}

/** Fill a template for one thread. Falls back to `fallback-<number>` if nothing usable is left. */
export function renderChannelName(
  template: string,
  vars: { number: number; user?: string },
  fallbackPrefix = "modmail",
): string {
  const filled = template
    .replace(/\{number\}/g, String(vars.number))
    .replace(/\{user\}/g, slugForDiscord(vars.user ?? "") || "user");
  const name = slugForDiscord(filled).slice(0, 100);
  return name || `${fallbackPrefix}-${vars.number}`;
}
