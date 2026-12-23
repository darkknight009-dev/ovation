import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  let db: "up" | "down" = "down";
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = "up";
  } catch {
    db = "down";
  }
  return NextResponse.json(
    { ok: db === "up", time: new Date().toISOString(), db, version: "0.1.0" },
    { status: db === "up" ? 200 : 503 },
  );
}
