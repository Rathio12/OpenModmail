import type { Client } from "discord.js";

/** Process-wide handles shared by the thin Discord adapters. */
export interface BotContext {
  client: Client;
  workspaceId: string;
}
