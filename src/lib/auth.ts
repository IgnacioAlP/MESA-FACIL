import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "mf_session";
const SESSION_DAYS = 7;

export function hashPassword(password: string, salt: string) {
  return scryptSync(password, salt, 64).toString("hex");
}

export function verifyPassword(password: string, storedHash: string) {
  const [salt, hash] = storedHash.split(":");
  if (!salt || !hash) return false;
  const supplied = Buffer.from(hashPassword(password, salt), "hex");
  const stored = Buffer.from(hash, "hex");
  return supplied.length === stored.length && timingSafeEqual(supplied, stored);
}

export function sessionTokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await prisma.tenantSession.create({
    data: {
      userId,
      tokenHash: sessionTokenHash(token),
      expiresAt: new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  return token;
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.tenantSession.deleteMany({ where: { tokenHash: sessionTokenHash(token) } });
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function requireAdminSession(request: NextRequest, tenantId: string) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.tenantSession.findUnique({
    where: { tokenHash: sessionTokenHash(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt <= new Date() || !session.user.active || session.user.tenantId !== tenantId) {
    return null;
  }
  return session.user;
}

export async function requireSession(request: NextRequest, tenantId: string) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.tenantSession.findUnique({
    where: { tokenHash: sessionTokenHash(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt <= new Date() || !session.user.active || session.user.tenantId !== tenantId) {
    return null;
  }
  return session.user;
}

export async function requireRole(request: NextRequest, tenantId: string, roles: string[]) {
  const user = await requireSession(request, tenantId);
  if (!user || !roles.includes(user.role)) return null;
  return user;
}

export async function requireAdminSessionForTenant(tenantId: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.tenantSession.findUnique({
    where: { tokenHash: sessionTokenHash(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt <= new Date() || !session.user.active || session.user.tenantId !== tenantId) {
    return null;
  }
  return session.user;
}

export async function requireSessionForTenant(tenantId: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.tenantSession.findUnique({
    where: { tokenHash: sessionTokenHash(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt <= new Date() || !session.user.active || session.user.tenantId !== tenantId) {
    return null;
  }
  return session.user;
}

export async function setSessionCookie(token: string, request?: NextRequest) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: request ? new URL(request.url).protocol === "https:" : process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}
