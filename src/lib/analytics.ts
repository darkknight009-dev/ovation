// Server-side analytics + audit helpers.
import "server-only";
import { prisma } from "@/lib/prisma";

export async function trackEvent(
  name: string,
  opts: { userId?: string | null; path?: string | null; props?: Record<string, string | number | boolean> } = {},
): Promise<void> {
  try {
    await prisma.analyticsEvent.create({
      data: {
        name,
        userId: opts.userId ?? null,
        path: opts.path ?? null,
        props: opts.props ? JSON.stringify(opts.props) : null,
      },
    });
  } catch (err) {
    console.error("analytics error", err);
  }
}

export async function logAudit(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string | null,
  detail?: string,
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: { actorId, action, entityType, entityId, detail: detail ?? null },
    });
  } catch (err) {
    console.error("audit error", err);
  }
}
