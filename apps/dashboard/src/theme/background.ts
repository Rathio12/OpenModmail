/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */
/** Personal page background: validation, readability, and applying it to the document. */

const HEX = /^#[0-9a-fA-F]{6}$/;
export const BACKGROUND_KEY = "om-bg";

export const isHexColor = (v: unknown): v is string => typeof v === "string" && HEX.test(v);

/** Relative luminance (WCAG) of a #rrggbb colour, 0 (black) to 1 (white). */
export function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

/** Light text on dark colours, dark text on light ones. */
export const themeForBackground = (hex: string): "dark" | "light" =>
  luminance(hex) > 0.4 ? "light" : "dark";

export function readStoredBackground(): string | null {
  try {
    const v = localStorage.getItem(BACKGROUND_KEY);
    return isHexColor(v) ? v : null;
  } catch {
    return null;
  }
}

export function storeBackground(hex: string | null): void {
  try {
    if (hex) localStorage.setItem(BACKGROUND_KEY, hex);
    else localStorage.removeItem(BACKGROUND_KEY);
  } catch {
    /* storage unavailable */
  }
}

/** Set or clear the colour on <html>. */
export function applyBackground(hex: string | null): void {
  const root = document.documentElement;
  if (hex) {
    root.style.setProperty("--user-bg", hex);
    root.setAttribute("data-user-bg", "");
  } else {
    root.style.removeProperty("--user-bg");
    root.removeAttribute("data-user-bg");
  }
}
