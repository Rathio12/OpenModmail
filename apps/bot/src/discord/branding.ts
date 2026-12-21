import { prisma } from "@openmodmail/database";
import { type Client, Routes } from "discord.js";
import { type Branding, imageHash, parseBranding } from "../logic/branding";
import { isHttpUrl, MAX_IMAGE_BYTES, sniffImage, toDataUri } from "../logic/image";
import { log } from "../log";
import type { BotContext } from "./context";

const DEBOUNCE_MS = 10_000;
const FETCH_TIMEOUT_MS = 10_000;

let current: Branding = {};
export const getBranding = (): Branding => current;

async function download(
  url: string,
): Promise<{ buf: Buffer; mime: NonNullable<ReturnType<typeof sniffImage>> }> {
  if (!isHttpUrl(url)) throw new Error("Branding image URL must be http(s)");
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Image download failed (${res.status})`);
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_IMAGE_BYTES) throw new Error("Image is larger than 8 MB");
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_IMAGE_BYTES) throw new Error("Image is larger than 8 MB");
  const mime = sniffImage(buf);
  if (!mime) throw new Error("Branding URL is not a PNG, JPEG or GIF image");
  return { buf, mime };
}

async function applyImages(client: Client<true>, b: Branding): Promise<void> {
  if (b.logoUrl) {
    const { buf } = await download(b.logoUrl);
    await client.user.setAvatar(buf);
  }
  if (b.bannerUrl) {
    const { buf, mime } = await download(b.bannerUrl);
    await client.rest.patch(Routes.user(), { body: { banner: toDataUri(buf, mime) } });
  }
}

export async function applyBranding(ctx: BotContext): Promise<void> {
  const client = ctx.client;
  if (!client.isReady()) return;
  const ws = await prisma.workspace.findUnique({
    where: { id: ctx.workspaceId },
    select: { branding: true },
  });
  const branding = parseBranding(ws?.branding);
  current = branding;
  const hash = imageHash(branding);

  const integ = await prisma.integration.findUnique({
    where: { workspaceId_type: { workspaceId: ctx.workspaceId, type: "discord" } },
  });
  const config = (
    integ?.config && typeof integ.config === "object" && !Array.isArray(integ.config)
      ? integ.config
      : {}
  ) as Record<string, unknown>;
  if (config.appliedBranding === hash) return;
  if (!branding.logoUrl && !branding.bannerUrl) return;

  try {
    await applyImages(client, branding);
    await prisma.integration.upsert({
      where: { workspaceId_type: { workspaceId: ctx.workspaceId, type: "discord" } },
      update: { config: { ...config, appliedBranding: hash }, lastError: null },
      create: {
        workspaceId: ctx.workspaceId,
        type: "discord",
        status: "CONNECTED",
        config: { appliedBranding: hash },
      },
    });
    log.info("applied bot branding");
  } catch (e) {
    const msg = `Branding update failed: ${e instanceof Error ? e.message : "unknown error"}`.slice(
      0,
      500,
    );
    log.warn(msg);
    await prisma.integration
      .upsert({
        where: { workspaceId_type: { workspaceId: ctx.workspaceId, type: "discord" } },
        update: { lastError: msg },
        create: {
          workspaceId: ctx.workspaceId,
          type: "discord",
          status: "CONNECTED",
          lastError: msg,
        },
      })
      .catch(() => undefined);
  }
}

let timer: NodeJS.Timeout | undefined;
/** Debounced trigger for `workspace.branding_updated`. */
export function scheduleBranding(ctx: BotContext): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(
    () => void applyBranding(ctx).catch((e: unknown) => log.error("branding failed", e)),
    DEBOUNCE_MS,
  );
}

export function cancelBranding(): void {
  if (timer) clearTimeout(timer);
}
