import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

const PLATFORM_COOKIE = "mf_platform_session";
const PLATFORM_SESSION_DAYS = 7;

export function platformTokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createPlatformSession(adminId: string) {
  const token = randomBytes(32).toString("base64url");
  await prisma.platformSession.create({
    data: {
      adminId,
      tokenHash: platformTokenHash(token),
      expiresAt: new Date(Date.now() + PLATFORM_SESSION_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  return token;
}

export async function requirePlatformAdmin(request: NextRequest) {
  const token = request.cookies.get(PLATFORM_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.platformSession.findUnique({
    where: { tokenHash: platformTokenHash(token) },
    include: { admin: true },
  });
  if (!session || session.expiresAt <= new Date() || !session.admin.active) return null;
  return session.admin;
}

export async function requirePlatformAdminForPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(PLATFORM_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.platformSession.findUnique({
    where: { tokenHash: platformTokenHash(token) },
    include: { admin: true },
  });
  if (!session || session.expiresAt <= new Date() || !session.admin.active) return null;
  return session.admin;
}

export async function setPlatformSessionCookie(token: string, request: NextRequest) {
  const cookieStore = await cookies();
  cookieStore.set(PLATFORM_COOKIE, token, {
    httpOnly: true,
    secure: new URL(request.url).protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: PLATFORM_SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function destroyPlatformSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(PLATFORM_COOKIE)?.value;
  if (token) await prisma.platformSession.deleteMany({ where: { tokenHash: platformTokenHash(token) } });
  cookieStore.delete(PLATFORM_COOKIE);
}
