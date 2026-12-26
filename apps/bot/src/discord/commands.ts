/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import {
  type Actor,
  assignTicket,
  claimTicket,
  closeTicket,
  findTicketByChannel,
  getTicket,
  listMessages,
  postStaffMessage,
  reopenTicket,
  unclaimTicket,
  updateTicket,
} from "@openmodmail/core";
import { prisma } from "@openmodmail/database";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  formatTranscript,
  type TicketPriority,
  type TicketStatus,
} from "@openmodmail/shared";
import {
  type ChatInputCommandInteraction,
  type Guild,
  type GuildMember,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { loadConfig } from "../config";
import { log } from "../log";
import { changeTags, formatThreadInfo, threadLink } from "../logic/threadInfo";
import { buildActor } from "./actor";
import type { BotContext } from "./context";
import { friendlyError } from "./errors";

export const COMMAND_DEFINITIONS = [
  new SlashCommandBuilder().setName("claim").setDescription("Claim this thread"),
  new SlashCommandBuilder().setName("unclaim").setDescription("Release this thread"),
  new SlashCommandBuilder().setName("close").setDescription("Close this thread"),
  new SlashCommandBuilder().setName("reopen").setDescription("Reopen this thread"),
  new SlashCommandBuilder()
    .setName("note")
    .setDescription("Add an internal note (not sent to the customer)")
    .addStringOption((o) =>
      o.setName("content").setDescription("Note text").setRequired(true).setMaxLength(2000),
    ),
  new SlashCommandBuilder()
    .setName("priority")
    .setDescription("Set the thread priority")
    .addStringOption((o) =>
      o
        .setName("level")
        .setDescription("Priority level")
        .setRequired(true)
        .addChoices(...TICKET_PRIORITIES.map((p) => ({ name: p, value: p }))),
    ),
  new SlashCommandBuilder()
    .setName("assign")
    .setDescription("Assign this thread to a staff member")
    .addUserOption((o) => o.setName("user").setDescription("Staff member").setRequired(true)),
  new SlashCommandBuilder()
    .setName("status")
    .setDescription("Set the thread status (use /close to close it)")
    .addStringOption((o) =>
      o
        .setName("value")
        .setDescription("New status")
        .setRequired(true)
        .addChoices(
          ...TICKET_STATUSES.filter((x) => x !== "CLOSED").map((x) => ({
            name: x.toLowerCase().replace(/_/g, " "),
            value: x,
          })),
        ),
    ),
  new SlashCommandBuilder()
    .setName("tag")
    .setDescription("Add or remove a tag on this thread")
    .addStringOption((o) =>
      o
        .setName("action")
        .setDescription("Add or remove")
        .setRequired(true)
        .addChoices({ name: "add", value: "add" }, { name: "remove", value: "remove" }),
    )
    .addStringOption((o) =>
      o.setName("tag").setDescription("Tag text").setRequired(true).setMaxLength(40),
    ),
  new SlashCommandBuilder().setName("transcript").setDescription("Get a text copy of this thread"),
  new SlashCommandBuilder().setName("info").setDescription("Show this thread's details"),
  new SlashCommandBuilder()
    .setName("dashboard")
    .setDescription("Get the link to this thread in the dashboard"),
].map((c) => c.toJSON());

export async function registerGuildCommands(guild: Guild): Promise<void> {
  try {
    await guild.commands.set(COMMAND_DEFINITIONS);
  } catch (e) {
    log.error(`failed to register commands in guild ${guild.id}`, e);
  }
}

type Ticket = NonNullable<Awaited<ReturnType<typeof findTicketByChannel>>>;

const isPriority = (v: string): v is TicketPriority =>
  (TICKET_PRIORITIES as readonly string[]).includes(v);

async function run(
  ctx: BotContext,
  i: ChatInputCommandInteraction,
  actor: Actor,
  ticket: Ticket,
): Promise<string> {
  switch (i.commandName) {
    case "claim":
      await claimTicket(actor, ticket.id);
      return "You claimed this thread.";
    case "unclaim":
      await unclaimTicket(actor, ticket.id);
      return "Thread released.";
    case "close":
      await closeTicket(actor, ticket.id);
      return "Thread closed.";
    case "reopen":
      await reopenTicket(actor, ticket.id);
      return "Thread reopened.";
    case "note":
      await postStaffMessage(actor, ticket.id, {
        content: i.options.getString("content", true),
        internal: true,
        source: "DISCORD",
        idempotencyKey: `discord:${i.id}`,
      });
      return "Internal note added.";
    case "priority": {
      const level = i.options.getString("level", true);
      if (!isPriority(level)) return "Unknown priority.";
      await updateTicket(actor, ticket.id, { priority: level });
      return `Priority set to **${level}**.`;
    }
    case "assign": {
      const target = i.options.getUser("user", true);
      const user = await prisma.user.findUnique({
        where: { discordId: target.id },
        select: { id: true },
      });
      if (!user)
        return "That person has no linked OpenModmail account (they need to link their Discord in the dashboard).";
      await assignTicket(actor, ticket.id, { userId: user.id });
      return `Assigned to <@${target.id}>.`;
    }
    case "status": {
      const value = i.options.getString("value", true);
      if (!(TICKET_STATUSES as readonly string[]).includes(value) || value === "CLOSED")
        return "Unknown status.";
      await updateTicket(actor, ticket.id, { status: value as TicketStatus });
      return `Status set to **${value.toLowerCase().replace(/_/g, " ")}**.`;
    }
    case "tag": {
      const action = i.options.getString("action", true) === "remove" ? "remove" : "add";
      const tag = i.options.getString("tag", true);
      const tags = changeTags(ticket.tags, action, tag);
      await updateTicket(actor, ticket.id, { tags });
      return action === "add" ? `Tagged **${tag.trim().toLowerCase()}**.` : "Tag removed.";
    }
    case "info":
      return formatThreadInfo(
        await getTicket(actor, ticket.id),
        threadLink(loadConfig().appUrl, ticket.id),
      );
    case "dashboard":
      await getTicket(actor, ticket.id);
      return threadLink(loadConfig().appUrl, ticket.id);
    default:
      return "Unknown command.";
  }
}

async function buildTranscript(actor: Actor, id: string): Promise<string> {
  const t = await getTicket(actor, id);
  const all: Awaited<ReturnType<typeof listMessages>> = [];
  for (let before: string | undefined; ;) {
    const page = await listMessages(actor, id, { before, limit: 200 });
    all.unshift(...page);
    if (page.length < 200) break;
    before = page[0]!.id;
  }
  return formatTranscript({
    number: t.number,
    subject: t.subject,
    customer: t.customer.username,
    status: t.status,
    openedAt: t.createdAt,
    messages: all.map((m) => ({
      createdAt: m.createdAt,
      author: m.authorUser?.displayName ?? m.authorCustomer?.username ?? m.authorName ?? "System",
      content: m.content,
      internal: m.isInternal,
      attachments: m.attachments.map((a) => a.url),
    })),
  });
}

export async function handleCommand(
  ctx: BotContext,
  i: ChatInputCommandInteraction,
): Promise<void> {
  const reply = (content: string) =>
    i.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
  try {
    const ticket = await findTicketByChannel(i.channelId);
    if (!ticket || !i.guild) {
      await reply("This command only works inside a modmail channel.");
      return;
    }
    const member: GuildMember = await i.guild.members.fetch(i.user.id);
    const actor = await buildActor(member, ctx.workspaceId);
    if (i.commandName === "claim" && !actor.userId) {
      await reply(
        "Link your Discord account to an OpenModmail user in the dashboard before claiming threads.",
      );
      return;
    }
    await i.deferReply({ flags: MessageFlags.Ephemeral });
    if (i.commandName === "transcript") {
      const text = await buildTranscript(actor, ticket.id);
      await i.editReply({
        content: `Transcript of thread #${ticket.number}.`,
        files: [{ attachment: Buffer.from(text, "utf8"), name: `thread-${ticket.number}.txt` }],
      });
      return;
    }
    const text = await run(ctx, i, actor, ticket);
    await i.editReply({ content: text, allowedMentions: { parse: [] } });
  } catch (e) {
    if (!(e instanceof Error) || e.name !== "AppError")
      log.error(`command /${i.commandName} failed`, e);
    const content = friendlyError(e);
    if (i.deferred || i.replied) await i.editReply({ content }).catch(() => undefined);
    else await reply(content).catch(() => undefined);
  }
}
