import { claimPendingDeliveries, markDelivered, markDeliveryFailed } from "@openmodmail/core";
import { brandEmbed } from "../logic/branding";
import { getBranding } from "./branding";
import { formatCustomerDelivery } from "../logic/format";
import { log } from "../log";
import type { BotContext } from "./context";

const INTERVAL_MS = 2000;

async function deliverBatch(ctx: BotContext): Promise<void> {
  const batch = await claimPendingDeliveries(10);
  for (const m of batch) {
    try {
      if (m.isInternal) throw new Error("refusing to deliver an internal note");
      const user = await ctx.client.users.fetch(m.ticket.customer.discordId);
      await user.send({
        embeds: [
          brandEmbed(
            formatCustomerDelivery({
              staffName: m.publicName ?? m.authorName,
              content: m.content,
              attachments: m.attachments,
            }),
            getBranding(),
            { footer: true },
          ),
        ],
        allowedMentions: { parse: [] },
      });
      await markDelivered(m.id);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "delivery failed";
      await markDeliveryFailed(m.id, msg).catch((err: unknown) =>
        log.error("could not record delivery failure", err),
      );
    }
  }
}

/** Polls for pending outbound messages. Returns a stop function. */
export function startDeliveryWorker(ctx: BotContext): () => void {
  let stopped = false;
  let timer: NodeJS.Timeout | undefined;
  const tick = async (): Promise<void> => {
    try {
      await deliverBatch(ctx);
    } catch (e) {
      log.error("delivery loop error", e);
    }
    if (!stopped) timer = setTimeout(() => void tick(), INTERVAL_MS);
  };
  void tick();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
}
