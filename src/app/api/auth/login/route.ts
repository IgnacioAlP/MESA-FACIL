import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, setSessionCookie, verifyPassword } from "@/lib/auth";

const schema = z.object({
  tenantSlug: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(200),
});

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos de inicio de sesión inválidos." }, { status: 400 });
  }
  const tenant = await prisma.tenant.findFirst({
    where: { slug: parsed.data.tenantSlug, active: true },
  });
  if (!tenant) return NextResponse.json({ error: "Restaurante no encontrado." }, { status: 404 });
  const user = await prisma.tenantUser.findUnique({
    where: { tenantId_email: { tenantId: tenant.id, email: parsed.data.email.toLowerCase() } },
  });
  if (!user || !user.active || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return NextResponse.json({ error: "Credenciales incorrectas." }, { status: 401 });
  }
  const token = await createSession(user.id);
  await setSessionCookie(token, request);
  return NextResponse.json({ ok: true, tenantSlug: tenant.slug, role: user.role });
}
