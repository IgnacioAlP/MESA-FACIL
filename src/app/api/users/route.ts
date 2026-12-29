import { NextRequest, NextResponse } from "next/server";
import { randomBytes, scryptSync } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { requireTenantFromRequest, tenantApiError } from "@/lib/tenant";

const roles = ["ADMIN", "MANAGER", "KITCHEN", "WAITER"] as const;
const createSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(200),
  role: z.enum(roles),
});

export async function GET(request: NextRequest) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  if (!(await requireRole(request, tenant.id, ["ADMIN"]))) {
    return NextResponse.json({ error: "Solo un administrador puede consultar usuarios." }, { status: 403 });
  }
  const users = await prisma.tenantUser.findMany({
    where: { tenantId: tenant.id },
    orderBy: { createdAt: "asc" },
    select: { id: true, email: true, role: true, active: true, createdAt: true },
  });
  return NextResponse.json(users);
}

export async function POST(request: NextRequest) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  if (!(await requireRole(request, tenant.id, ["ADMIN"]))) {
    return NextResponse.json({ error: "Solo un administrador puede crear usuarios." }, { status: 403 });
  }
  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos de usuario inválidos.", details: parsed.error.flatten() }, { status: 400 });
  }
  const existing = await prisma.tenantUser.findUnique({
    where: { tenantId_email: { tenantId: tenant.id, email: parsed.data.email } },
  });
  if (existing) return NextResponse.json({ error: "Ya existe un usuario con ese correo." }, { status: 409 });
  const salt = randomBytes(16).toString("hex");
  const passwordHash = `${salt}:${scryptSync(parsed.data.password, salt, 64).toString("hex")}`;
  const user = await prisma.tenantUser.create({
    data: { tenantId: tenant.id, email: parsed.data.email, passwordHash, role: parsed.data.role },
    select: { id: true, email: true, role: true, active: true, createdAt: true },
  });
  return NextResponse.json(user, { status: 201 });
}
