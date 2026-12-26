/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { readdir, readFile } from "node:fs/promises";
import type { Client } from "discord.js";
import { log } from "../log";
import { setIcons } from "../logic/icons";

const DIR = new URL("../../assets/emoji/", import.meta.url);
const PREFIX = "om_";

/**
 * Make the bundled OpenModmail emojis available as application emojis (usable in every server).
 * Missing ones are uploaded once; existing ones are reused. Failures leave the text-only fallback.
 */
export async function syncEmojis(client: Client<true>): Promise<void> {
  const files = (await readdir(DIR)).filter((f) => f.startsWith(PREFIX));
  const existing = await client.application.emojis.fetch();
  const byName = new Map([...existing.values()].map((e) => [e.name, e]));
  const out = new Map<string, string>();
  for (const file of files) {
    const name = file.replace(/\.(png|gif)$/, "");
    let emoji = byName.get(name);
    if (!emoji) {
      emoji = await client.application.emojis
        .create({ attachment: await readFile(new URL(file, DIR)), name })
        .catch((e: unknown) => {
          log.warn(`could not upload emoji ${name}: ${e instanceof Error ? e.message : "unknown"}`);
          return undefined;
        });
    }
    if (emoji) out.set(name.slice(PREFIX.length), emoji.toString());
  }
  setIcons(out);
  log.info(`emoji ready: ${out.size} of ${files.length}`);
}
