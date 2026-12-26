/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { prisma } from "@openmodmail/database";
import { AttachmentBuilder, type Client } from "discord.js";
import { loadConfig } from "../config";
import { log } from "../log";
import { setIcons } from "../logic/icons";

const DIR = new URL("../../assets/emoji/", import.meta.url);
const PREFIX = "om_";

const where = (workspaceId: string) => ({ workspaceId_type: { workspaceId, type: "discord" } });

async function readConfig(workspaceId: string): Promise<Record<string, unknown>> {
  const row = await prisma.integration.findUnique({ where: where(workspaceId) });
  return (
    row?.config && typeof row.config === "object" && !Array.isArray(row.config) ? row.config : {}
  ) as Record<string, unknown>;
}

async function saveConfig(
  workspaceId: string,
  config: Record<string, unknown>,
  patch: Record<string, unknown>,
): Promise<void> {
  await prisma.integration.upsert({
    where: where(workspaceId),
    update: { config: { ...config, ...patch } as object },
    create: { workspaceId, type: "discord", status: "CONNECTED", config: patch as object },
  });
}

/**
 * Make the bundled OpenModmail emoji available as application emoji (usable in every server).
 * When the bundled images change, the old uploads are deleted and replaced. Failures leave the
 * text-only fallback.
 */
export async function syncEmojis(client: Client<true>, workspaceId: string): Promise<void> {
  const files = (await readdir(DIR)).filter((f) => f.startsWith(PREFIX)).sort();
  const buffers = await Promise.all(files.map((f) => readFile(new URL(f, DIR))));
  const hash = createHash("sha256")
    .update(Buffer.concat(buffers))
    .update(files.join(","))
    .digest("hex")
    .slice(0, 16);
  const config = await readConfig(workspaceId);
  const existing = await client.application.emojis.fetch();
  const byName = new Map([...existing.values()].map((e) => [e.name, e]));

  const outdated = config.emojiPack !== hash;
  if (outdated) {
    for (const [name, emoji] of byName) {
      if (!name?.startsWith(PREFIX)) continue;
      await client.application.emojis.delete(emoji).catch(() => undefined);
      byName.delete(name);
    }
  }

  const out = new Map<string, string>();
  for (const [i, file] of files.entries()) {
    const name = file.replace(/\.(png|gif)$/, "");
    let emoji = byName.get(name);
    if (!emoji) {
      emoji = await client.application.emojis
        .create({ attachment: buffers[i]!, name })
        .catch((e: unknown) => {
          log.warn(`could not upload emoji ${name}: ${e instanceof Error ? e.message : "unknown"}`);
          return undefined;
        });
    }
    if (emoji) out.set(name.slice(PREFIX.length), emoji.toString());
  }
  if (outdated && out.size === files.length)
    await saveConfig(workspaceId, config, { emojiPack: hash });
  await dmIcons(client, workspaceId, files, buffers, hash);
  setIcons(out);
  log.info(`emoji ready: ${out.size} of ${files.length}`);
}

/**
 * Send the icon files to ICON_DM_USER_ID, ten per message (Discord's attachment limit).
 * It happens once per user and icon set; the result is remembered in the Discord integration config.
 */
async function dmIcons(
  client: Client<true>,
  workspaceId: string,
  files: string[],
  buffers: Buffer[],
  hash: string,
): Promise<void> {
  const userId = loadConfig().iconDmUserId;
  if (!userId || files.length === 0) return;
  const marker = `${userId}:${hash}`;
  try {
    const config = await readConfig(workspaceId);
    if (config.iconsSentTo === marker) return;
    const user = await client.users.fetch(userId);
    for (let i = 0; i < files.length; i += 10) {
      await user.send({
        content: i === 0 ? `OpenModmail emoji (${files.length} files):` : undefined,
        files: files
          .slice(i, i + 10)
          .map((f, j) => new AttachmentBuilder(buffers[i + j]!, { name: f })),
      });
    }
    await saveConfig(workspaceId, config, { iconsSentTo: marker });
  } catch (e) {
    log.warn(`could not DM the icons: ${e instanceof Error ? e.message : "unknown"}`);
  }
}
