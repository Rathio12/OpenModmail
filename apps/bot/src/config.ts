export interface BotConfig {
  token: string;
  redisUrl: string;
}

/** Reads env. The token is never logged. DATABASE_URL is consumed by Prisma directly. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): BotConfig {
  return { token: (env.DISCORD_TOKEN ?? "").trim(), redisUrl: (env.REDIS_URL ?? "").trim() };
}
