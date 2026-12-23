import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hasPermission, isSameOriginRequest } from "@/lib/auth/session";
import { firstZodError, moderateSchema } from "@/lib/validation";
import { logAudit } from "@/lib/analytics";

const NEXT_STATUS: Record<string, string> = {
  publish: "PUBLISHED",
  reject: "REJECTED",
  unpublish: "DRAFT",
  submit: "SUBMITTED",
};

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSameOriginRequest(req))) {
    return NextResponse.json({ error: "Bad request origin." }, { status: 403 });
  }
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!hasPermission(user, "events.publish")) {
    return NextResponse.json({ error: "You do not have permission to moderate events." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = moderateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });

  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });

  const status = NEXT_STATUS[parsed.data.action];
  const updated = await prisma.event.update({
    where: { id },
    data: { status, lastSyncedAt: new Date() },
    select: { id: true, status: true, slug: true },
  });
  await logAudit(user.id, `event.${parsed.data.action}`, "event", id, `${event.slug}: ${event.status} -> ${status}`);
  return NextResponse.json({ event: updated });
}
