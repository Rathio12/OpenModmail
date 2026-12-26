/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { setTicketChannel } from "@openmodmail/core";
import { prisma } from "@openmodmail/database";
import { renderChannelName } from "@openmodmail/shared";
import {
  ChannelType,
  OverwriteType,
  PermissionFlagsBits,
  type TextChannel,
  type ThreadChannel,
} from "discord.js";
import { log } from "../log";
import { parseRoleMappings, staffDiscordRoleIds } from "../logic/permissions";
import { rememberChannel } from "./channelCache";
import type { BotContext } from "./context";

/** Where staff talk about one modmail thread: a channel, or a thread inside a channel. */
export type TicketSurface = TextChannel | ThreadChannel;

const STAFF_ALLOW = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.EmbedLinks,
];

/** True when @everyone can read the channel, so anything posted there is public. */
const visibleToEveryone = (channel: TextChannel): boolean =>
  channel.permissionsFor(channel.guild.roles.everyone)?.has(PermissionFlagsBits.ViewChannel) ??
  true;

/**
 * Thread mode only: true when the thread's parent channel is public or cannot be resolved.
 * Parent permissions can change after a thread exists, so this is checked before each mirror.
 * Channels made per thread are private by construction.
 */
export function isExposedThread(surface: TicketSurface): boolean {
  if (surface.type === ChannelType.GuildText) return false;
  const parent = surface.parent;
  return !parent || parent.type !== ChannelType.GuildText || visibleToEveryone(parent);
}

/**
 * Open the staff-side surface for a new modmail thread, as the linked server's delivery mode says:
 * a channel named from its template, a public thread under its chosen channel, or nothing.
 */
export async function createTicketChannel(
  ctx: BotContext,
  ticketId: string,
  number: number,
  customerName = "",
): Promise<TicketSurface | null> {
  const links = await prisma.guildLink.findMany({
    where: { workspaceId: ctx.workspaceId },
    orderBy: { id: "asc" },
  });
  const link =
    links.find((l) => l.ticketCategoryId && ctx.client.guilds.cache.has(l.guildId)) ??
    links.find((l) => ctx.client.guilds.cache.has(l.guildId));
  if (!link || link.deliveryMode === "WEBSITE") return null;
  const guild = ctx.client.guilds.cache.get(link.guildId);
  const me = guild?.members.me;
  if (!guild || !me) return null;

  const name = renderChannelName(link.channelNameTemplate, { number, user: customerName });
  let surface: TicketSurface;
  if (link.deliveryMode === "THREAD") {
    const parent = link.threadParentId
      ? await guild.channels.fetch(link.threadParentId).catch(() => null)
      : null;
    if (parent?.type !== ChannelType.GuildText) {
      log.warn(`server ${guild.id} is set to threads but has no usable parent text channel`);
      return null;
    }
    if (visibleToEveryone(parent)) {
      log.warn(
        `server ${guild.id}: the thread channel is visible to @everyone, so customer messages would be public. Make it staff-only.`,
      );
      return null;
    }
    surface = await parent.threads.create({
      name,
      type: ChannelType.PublicThread,
      autoArchiveDuration: 10080,
    });
  } else {
    const staffRoles = staffDiscordRoleIds(parseRoleMappings(link.roleMappings)).filter((id) =>
      guild.roles.cache.has(id),
    );
    surface = await guild.channels.create({
      name,
      type: ChannelType.GuildText,
      ...(link.ticketCategoryId && guild.channels.cache.has(link.ticketCategoryId)
        ? { parent: link.ticketCategoryId }
        : {}),
      permissionOverwrites: [
        { id: guild.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
        {
          id: me.id,
          type: OverwriteType.Member,
          allow: [...STAFF_ALLOW, PermissionFlagsBits.ManageChannels],
        },
        ...staffRoles.map((id) => ({ id, type: OverwriteType.Role, allow: STAFF_ALLOW })),
      ],
    });
  }
  await setTicketChannel(ticketId, guild.id, surface.id);
  rememberChannel(ticketId, surface.id);
  return surface;
}

export async function fetchTicketChannel(
  ctx: BotContext,
  channelId: string,
): Promise<TicketSurface | null> {
  const ch = await ctx.client.channels.fetch(channelId).catch(() => null);
  if (!ch) return null;
  return ch.type === ChannelType.GuildText || ch.isThread() ? ch : null;
}

/**
 * Closed: staff can read but not write and the name changes. Reopened: both are restored.
 * A thread is locked and archived instead, since it has no per-role permissions.
 */
export async function setChannelClosed(
  channel: TicketSurface,
  number: number,
  closed: boolean,
  customerName = "",
): Promise<void> {
  const link = await prisma.guildLink.findUnique({ where: { guildId: channel.guild.id } });
  const name = renderChannelName(
    closed
      ? (link?.closedNameTemplate ?? "closed-{number}")
      : (link?.channelNameTemplate ?? "modmail-{number}"),
    { number, user: customerName },
    closed ? "closed" : "modmail",
  );
  if (channel.type !== ChannelType.GuildText) {
    if (closed) {
      await channel.setName(name);
      await channel.setLocked(true);
      await channel.setArchived(true);
    } else {
      await channel.setArchived(false);
      await channel.setLocked(false);
      await channel.setName(name);
    }
    return;
  }
  const staff = staffDiscordRoleIds(parseRoleMappings(link?.roleMappings)).filter((id) =>
    channel.guild.roles.cache.has(id),
  );
  for (const roleId of staff) {
    await channel.permissionOverwrites.edit(roleId, { SendMessages: !closed });
  }
  await channel.setName(name);
}
