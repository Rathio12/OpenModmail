/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

export interface SavedView {
  name: string;
  /** URL search string of the Threads page, without the leading "?". */
  query: string;
}

export const MAX_VIEWS = 10;

/** Adds a view, replacing one with the same name. Returns the list unchanged when it cannot be saved. */
export function addView(views: SavedView[], name: string, query: string): SavedView[] {
  const n = name.trim().slice(0, 40);
  const q = query.replace(/^\?/, "");
  if (!n || !q) return views;
  const rest = views.filter((v) => v.name !== n);
  return rest.length >= MAX_VIEWS ? views : [...rest, { name: n, query: q }];
}

export const removeView = (views: SavedView[], name: string): SavedView[] =>
  views.filter((v) => v.name !== name);
