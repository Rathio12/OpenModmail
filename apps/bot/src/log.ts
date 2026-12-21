export const log = {
  info: (msg: string): void => console.log(`[bot] ${msg}`),
  warn: (msg: string): void => console.warn(`[bot] ${msg}`),
  error: (msg: string, err?: unknown): void => {
    console.error(`[bot] ${msg}`, err instanceof Error ? err.message : (err ?? ""));
  },
};
