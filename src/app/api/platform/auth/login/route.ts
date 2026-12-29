import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";
import { createPlatformSession, setPlatformSessionCookie } from "@/lib/platform-auth";

const schema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(200),
});

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Datos de inicio de sesión inválidos." }, { status: 400 });
  const admin = await prisma.platformAdmin.findUnique({ where: { email: parsed.data.email } });
  if (!admin || !admin.active || !verifyPassword(parsed.data.password, admin.passwordHash)) {
    return NextResponse.json({ error: "Credenciales incorrectas." }, { status: 401 });
  }
  const token = await createPlatformSession(admin.id);
  await setPlatformSessionCookie(token, request);
  return NextResponse.json({ ok: true });
}
