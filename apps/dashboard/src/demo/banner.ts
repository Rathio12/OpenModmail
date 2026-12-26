/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

/** A thin strip above the app so nobody mistakes the demo for a live workspace. */
export function showDemoBanner(): void {
  const bar = document.createElement("div");
  bar.setAttribute("role", "note");
  bar.textContent = "Demo with sample data. Changes stay in this tab and nothing is sent anywhere.";
  Object.assign(bar.style, {
    position: "fixed",
    bottom: "0",
    left: "0",
    right: "0",
    zIndex: "1000",
    padding: "6px 12px",
    textAlign: "center",
    font: "500 12px var(--font-sans, system-ui)",
    background: "#ffc61a",
    color: "#16181d",
  });
  document.body.appendChild(bar);
}
