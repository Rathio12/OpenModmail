/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { afterEach, describe, expect, it } from "vitest";
import { formatAcknowledgement, formatTicketOpenedEmbed } from "./format";
import { icon, setIcons, withIcon } from "./icons";

afterEach(() => setIcons(new Map()));

describe("icons", () => {
  it("falls back to plain text while no emoji are loaded", () => {
    expect(icon("mail")).toBe("");
    expect(withIcon("mail", "Thread #1")).toBe("Thread #1");
    expect(formatAcknowledgement().title).toBe("Message received");
  });

  it("puts the emoji in front of the text once they are loaded", () => {
    setIcons(new Map([["mail", "<:om_mail:123>"]]));
    expect(withIcon("mail", "Thread #1")).toBe("<:om_mail:123> Thread #1");
    expect(formatTicketOpenedEmbed(5, "sam").title).toBe("<:om_mail:123> Thread #5");
  });
});
