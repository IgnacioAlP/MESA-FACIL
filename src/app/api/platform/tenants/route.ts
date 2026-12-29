import { NextRequest, NextResponse } from "next/server";
import { randomBytes, scryptSync } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePlatformAdmin } from "@/lib/platform-auth";

const slugSchema = z.string().trim().toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Usa solo letras minúsculas, números y guiones.")
  .min(3).max(80);
const schema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  adminEmail: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  adminPassword: z.string().min(8).max(200),
});

export async function GET(request: NextRequest) {
  if (!(await requirePlatformAdmin(request))) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      active: true,
      createdAt: true,
      _count: { select: { users: true, tables: true } },
    },
  });
  return NextResponse.json(tenants);
}

export async function POST(request: NextRequest) {
  if (!(await requirePlatformAdmin(request))) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos de tenant inválidos.", details: parsed.error.flatten() }, { status: 400 });
  }
  const existingTenant = await prisma.tenant.findUnique({ where: { slug: parsed.data.slug } });
  if (existingTenant) return NextResponse.json({ error: "Ese slug ya está registrado." }, { status: 409 });
  const existingAdmin = await prisma.tenantUser.findFirst({
    where: { email: parsed.data.adminEmail },
  });
  if (existingAdmin) return NextResponse.json({ error: "Ese correo ya pertenece a otro tenant." }, { status: 409 });
  const salt = randomBytes(16).toString("hex");
  const passwordHash = `${salt}:${scryptSync(parsed.data.adminPassword, salt, 64).toString("hex")}`;
  const tenant = await prisma.$transaction(async (tx) => {
    const createdTenant = await tx.tenant.create({
      data: { name: parsed.data.name, slug: parsed.data.slug },
    });
    await tx.tenantUser.create({
      data: {
        tenantId: createdTenant.id,
        email: parsed.data.adminEmail,
        passwordHash,
        role: "ADMIN",
      },
    });
    return createdTenant;
  });
  return NextResponse.json({
    id: tenant.id,
    name: tenant.name,
    slug: tenant.slug,
    active: tenant.active,
  }, { status: 201 });
}
