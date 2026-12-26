/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { describe, expect, it } from "vitest";
import { formatTranscript } from "./transcript";

describe("formatTranscript", () => {
  it("lists the header, messages, notes and attachments", () => {
    const text = formatTranscript({
      number: 12,
      subject: "Ban appeal",
      customer: "sam.q",
      status: "CLOSED",
      openedAt: "2026-12-26T10:00:00Z",
      messages: [
        {
          createdAt: "2026-12-26T10:00:00Z",
          author: "sam.q",
          content: "Hi",
          internal: false,
          attachments: [],
        },
        {
          createdAt: "2026-12-26T10:05:00Z",
          author: "Mika",
          content: "Checking logs",
          internal: true,
          attachments: ["https://x/y.png"],
        },
      ],
    });
    expect(text).toContain("Thread #12: Ban appeal");
    expect(text).toContain("[2026-12-26 10:00 UTC] sam.q\nHi");
    expect(text).toContain("Mika (internal note)\nChecking logs\nAttachment: https://x/y.png");
  });
});
