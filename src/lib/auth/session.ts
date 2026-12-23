// Server-side session helpers (cookie -> DB session -> user + role permissions).
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "session";
const SESSION_DAYS = 30;

export interface AuthOrg {
  id: string;
  name: string;
  slug: string;
  type: string;
  memberRole: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  homeCity: string | null;
  roles: string[];
  permissions: string[];
  organizations: AuthOrg[];
}

function hashToken(token: string): string {
  return createHash("sha256").update(`${token}:${process.env.SESSION_SECRET ?? "dev-secret"}`).digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({ data: { tokenHash: hashToken(token), userId, expiresAt } });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  jar.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        include: {
          roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
          memberships: { include: { organization: true } },
        },
      },
    },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }
  const u = session.user;
  const roles = u.roles.map((r) => r.role.name);
  const permissionSet = new Set<string>();
  for (const r of u.roles) {
    for (const rp of r.role.permissions) permissionSet.add(rp.permission.name);
  }
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    homeCity: u.homeCity,
    roles,
    permissions: [...permissionSet],
    organizations: u.memberships.map((m) => ({
      id: m.organization.id,
      name: m.organization.name,
      slug: m.organization.slug,
      type: m.organization.type,
      memberRole: m.role,
    })),
  };
});

export function hasPermission(user: AuthUser | null, permission: string): boolean {
  return !!user && user.permissions.includes(permission);
}

export function hasRole(user: AuthUser | null, role: string): boolean {
  return !!user && user.roles.includes(role);
}

export function isAdmin(user: AuthUser | null): boolean {
  return hasRole(user, "SUPER_ADMIN") || hasRole(user, "OPS_ADMIN");
}

export function organizerOrg(user: AuthUser | null): AuthOrg | null {
  if (!user) return null;
  return user.organizations.find((o) => o.type === "ORGANIZER") ?? null;
}

/** For pages: redirect to login when signed out, or to home when lacking permission. */
export async function requirePageUser(nextPath: string): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

export async function requirePagePermission(permission: string, nextPath: string): Promise<AuthUser> {
  const user = await requirePageUser(nextPath);
  if (!hasPermission(user, permission)) redirect("/account?denied=1");
  return user;
}

/** CSRF guard for mutating API routes: Origin (if sent) must match Host. */
export async function isSameOriginRequest(req: Request): Promise<boolean> {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser client without cookies from a browser form
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
