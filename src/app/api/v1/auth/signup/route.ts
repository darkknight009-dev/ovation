import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { createSession, isSameOriginRequest } from "@/lib/auth/session";
import { firstZodError, signupSchema } from "@/lib/validation";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { trackEvent } from "@/lib/analytics";
import { getCity } from "@/lib/engine/catalog";

export async function POST(req: Request) {
  if (!(await isSameOriginRequest(req))) {
    return NextResponse.json({ error: "Bad request origin." }, { status: 403 });
  }
  const limit = rateLimit(clientKey(req, "signup"), 8, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json({ error: "Too many attempts. Try again shortly." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
  }
  const { name, email, password } = parsed.data;
  const homeCity = parsed.data.homeCity && getCity(parsed.data.homeCity) ? parsed.data.homeCity : null;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const customerRole = await prisma.role.findUnique({ where: { name: "CUSTOMER" } });
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: hashPassword(password),
      homeCity,
      roles: customerRole ? { create: [{ roleId: customerRole.id }] } : undefined,
    },
  });
  await createSession(user.id);
  await trackEvent("auth_signup", { userId: user.id, path: "/signup" });
  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } }, { status: 201 });
}
