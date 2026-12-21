import { receiveCustomerMessage, upsertCustomer } from "@openmodmail/core";
import { prisma } from "@openmodmail/database";
import type { DMChannel, Message } from "discord.js";
import { SeenSet } from "../logic/dedupe";
import { brandEmbed } from "../logic/branding";
import { getBranding } from "./branding";
import { formatAcknowledgement, formatMirrorEmbed, formatTicketOpenedEmbed } from "../logic/format";
import { log } from "../log";
import type { BotContext } from "./context";
import { createTicketChannel } from "./ticketChannels";

/** Message ids already posted into staff channels, shared with the event mirror. */
export const mirrored = new SeenSet();

export async function handleCustomerDm(ctx: BotContext, message: Message): Promise<void> {
  const customer = await upsertCustomer(ctx.workspaceId, {
    discordId: message.author.id,
    username: message.author.username,
    avatarUrl: message.author.displayAvatarURL(),
  });
  const attachments = [...message.attachments.values()].map((a) => ({
    url: a.url,
    filename: a.name,
    contentType: a.contentType,
    size: a.size,
  }));
  const content = message.content.trim() || (attachments.length > 0 ? "" : "(empty message)");
  const result = await receiveCustomerMessage({
    workspaceId: ctx.workspaceId,
    customerId: customer.id,
    content,
    idempotencyKey: `discord:${message.id}`,
    attachments,
  });
  if (result.duplicate || !result.ticketCreated) return;

  await (message.channel as DMChannel)
    .send({ embeds: [brandEmbed(formatAcknowledgement(), getBranding(), { footer: true })] })
    .catch((e: unknown) =>
      log.warn(`ack DM failed: ${e instanceof Error ? e.message : "unknown"}`),
    );

  const ticket = await prisma.ticket.findUnique({
    where: { id: result.ticketId },
    select: { number: true },
  });
  if (!ticket) return;
  const channel = await createTicketChannel(ctx, result.ticketId, ticket.number).catch(
    (e: unknown) => {
      log.error(`could not create channel for ticket ${ticket.number}`, e);
      return null;
    },
  );
  if (!channel) return;
  await channel.send({ embeds: [formatTicketOpenedEmbed(ticket.number, customer.username)] });
  if (mirrored.add(result.message.id)) {
    await channel.send({
      embeds: [
        formatMirrorEmbed({
          authorType: result.message.authorType,
          source: result.message.source,
          isInternal: result.message.isInternal,
          authorName: customer.username,
          content: result.message.content,
          attachments: result.message.attachments,
        }),
      ],
    });
  }
}
