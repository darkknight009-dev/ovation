import { NextResponse } from "next/server";
import { destroySession, isSameOriginRequest } from "@/lib/auth/session";

export async function POST(req: Request) {
  if (!(await isSameOriginRequest(req))) {
    return NextResponse.json({ error: "Bad request origin." }, { status: 403 });
  }
  await destroySession();
  return NextResponse.json({ ok: true });
}
