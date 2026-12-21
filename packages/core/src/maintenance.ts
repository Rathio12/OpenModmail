import { prisma } from "@openmodmail/database";
import { emitEvent } from "./events";
import { postSystemMessage } from "./messages";
import { recordTicketEvent } from "./tickets";
import { systemActor } from "./actor";

interface WorkspaceSettings {
  autoCloseDays?: number;
  retentionDays?: number;
  closeMessage?: string;
}

const DAY = 86_400_000;

/**
 * Periodic housekeeping, safe to run on every API start and hourly:
 *  - auto-close tickets that have waited on the customer longer than settings.autoCloseDays
 *  - delete closed tickets older than settings.retentionDays (0 / unset = keep forever)
 *  - purge expired sessions, used or expired reset tokens, and old notifications
 */
export async function runMaintenance(now = new Date()) {
  const result = { autoClosed: 0, deletedTickets: 0 };
  const workspaces = await prisma.workspace.findMany({ select: { id: true, settings: true } });

  for (const ws of workspaces) {
    const s = (ws.settings ?? {}) as WorkspaceSettings;

    if (s.autoCloseDays && s.autoCloseDays > 0) {
      const cutoff = new Date(now.getTime() - s.autoCloseDays * DAY);
      const stale = await prisma.ticket.findMany({
        where: { workspaceId: ws.id, status: "WAITING_FOR_USER", lastMessageAt: { lt: cutoff } },
        select: { id: true },
        take: 200,
      });
      for (const t of stale) {
        // updateMany with the status guard keeps this race-free against a customer reply.
        const res = await prisma.ticket.updateMany({
          where: { id: t.id, status: "WAITING_FOR_USER", lastMessageAt: { lt: cutoff } },
          data: { status: "CLOSED", closedAt: now },
        });
        if (res.count === 0) continue;
        await recordTicketEvent(t.id, systemActor(ws.id), "auto_closed", {
          afterDays: s.autoCloseDays,
        });
        await postSystemMessage(
          ws.id,
          t.id,
          s.closeMessage ||
            "Your ticket was closed because we did not hear back. Reply to open a new one.",
          true,
        );
        await emitEvent({
          type: "ticket.closed",
          workspaceId: ws.id,
          ticketId: t.id,
          data: { change: "auto_closed" },
        });
        result.autoClosed++;
      }
    }

    if (s.retentionDays && s.retentionDays > 0) {
      const cutoff = new Date(now.getTime() - s.retentionDays * DAY);
      const res = await prisma.ticket.deleteMany({
        where: { workspaceId: ws.id, status: "CLOSED", closedAt: { lt: cutoff } },
      });
      result.deletedTickets += res.count;
    }
  }

  await prisma.session.deleteMany({
    where: {
      OR: [{ expiresAt: { lt: now } }, { revokedAt: { lt: new Date(now.getTime() - 7 * DAY) } }],
    },
  });
  await prisma.passwordResetToken.deleteMany({
    where: { OR: [{ expiresAt: { lt: now } }, { usedAt: { not: null } }] },
  });
  await prisma.notification.deleteMany({
    where: { createdAt: { lt: new Date(now.getTime() - 90 * DAY) } },
  });
  return result;
}

export function startMaintenance(intervalMs = 3_600_000): () => void {
  const run = () => runMaintenance().catch((e) => console.error("maintenance failed", e));
  void run();
  const timer = setInterval(run, intervalMs);
  return () => clearInterval(timer);
}
