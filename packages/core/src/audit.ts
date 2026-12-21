import { prisma, type Prisma } from "@openmodmail/database";
import { type Actor, actorRef } from "./actor";

export async function audit(
  actor: Actor,
  action: string,
  target?: string,
  data: Prisma.InputJsonObject = {},
): Promise<void> {
  const { actorType, actorId } = actorRef(actor);
  await prisma.auditLog.create({
    data: { workspaceId: actor.workspaceId, actorType, actorId, action, target, data },
  });
}

export async function listAudit(workspaceId: string, page = 1, pageSize = 50) {
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.auditLog.count({ where: { workspaceId } }),
  ]);
  return { items, total, page, pageSize };
}
