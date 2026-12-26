/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { readdir, readFile } from "node:fs/promises";
import { AttachmentBuilder, type Client } from "discord.js";
import { loadConfig } from "../config";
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
  const created: { name: string; file: string; markup: string }[] = [];
  for (const file of files) {
    const name = file.replace(/\.(png|gif)$/, "");
    let emoji = byName.get(name);
    const isNew = !emoji;
    if (!emoji) {
      emoji = await client.application.emojis
        .create({ attachment: await readFile(new URL(file, DIR)), name })
        .catch((e: unknown) => {
          log.warn(`could not upload emoji ${name}: ${e instanceof Error ? e.message : "unknown"}`);
          return undefined;
        });
    }
    if (emoji) {
      out.set(name.slice(PREFIX.length), emoji.toString());
      if (isNew) created.push({ name, file, markup: emoji.toString() });
    }
  }
  if (created.length) await dmNewIcons(client, created);
  setIcons(out);
  log.info(`emoji ready: ${out.size} of ${files.length}`);
}

/** Send the freshly uploaded icon files to ICON_DM_USER_ID, ten per message (Discord's attachment limit). */
async function dmNewIcons(
  client: Client<true>,
  created: { name: string; file: string; markup: string }[],
): Promise<void> {
  const userId = loadConfig().iconDmUserId;
  if (!userId) return;
  try {
    const user = await client.users.fetch(userId);
    for (let i = 0; i < created.length; i += 10) {
      const batch = created.slice(i, i + 10);
      await user.send({
        content: i === 0 ? `Uploaded ${created.length} new OpenModmail emoji:` : undefined,
        files: await Promise.all(
          batch.map(
            async (c) =>
              new AttachmentBuilder(await readFile(new URL(c.file, DIR)), { name: c.file }),
          ),
        ),
      });
    }
  } catch (e) {
    log.warn(`could not DM the new icons: ${e instanceof Error ? e.message : "unknown"}`);
  }
}
