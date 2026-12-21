import { prisma } from "@openmodmail/database";
import type { Client, Guild } from "discord.js";
import { log } from "../log";
import type { BotContext } from "./context";

export async function setIntegrationStatus(
  workspaceId: string,
  status: "CONNECTED" | "ERROR",
  lastError: string | null,
): Promise<void> {
  await prisma.integration.upsert({
    where: { workspaceId_type: { workspaceId, type: "discord" } },
    update: { status, lastError },
    create: { workspaceId, type: "discord", status, lastError },
  });
}

export async function syncGuild(ctx: BotContext, guild: Guild): Promise<void> {
  try {
    await prisma.guildLink.upsert({
      where: { guildId: guild.id },
      update: { guildName: guild.name },
      create: { workspaceId: ctx.workspaceId, guildId: guild.id, guildName: guild.name },
    });
    await setIntegrationStatus(ctx.workspaceId, "CONNECTED", null);
  } catch (e) {
    log.error(`failed to sync guild ${guild.id}`, e);
    await setIntegrationStatus(
      ctx.workspaceId,
      "ERROR",
      e instanceof Error ? e.message.slice(0, 500) : "sync failed",
    ).catch(() => undefined);
  }
}

export async function syncAllGuilds(ctx: BotContext, client: Client<true>): Promise<void> {
  for (const guild of client.guilds.cache.values()) await syncGuild(ctx, guild);
}
