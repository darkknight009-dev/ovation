import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isSameOriginRequest } from "@/lib/auth/session";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSameOriginRequest(req))) {
    return NextResponse.json({ error: "Bad request origin." }, { status: 403 });
  }
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const trip = await prisma.tripPlan.findUnique({ where: { id }, select: { id: true, userId: true } });
  if (!trip || trip.userId !== user.id) {
    return NextResponse.json({ error: "Trip not found." }, { status: 404 });
  }
  await prisma.tripPlan.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
