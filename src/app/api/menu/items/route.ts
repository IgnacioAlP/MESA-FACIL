import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { menuItemPatchSchema, menuItemSchema, uuidSchema } from "@/lib/validation";
import { z } from "zod";
import { requireTenantFromRequest, tenantApiError } from "@/lib/tenant";
import { requireRole } from "@/lib/auth";

const itemUpdateSchema = z.object({ id: uuidSchema, data: menuItemPatchSchema });
const itemDeleteSchema = z.object({ id: uuidSchema });

export async function POST(request: NextRequest) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  if (!(await requireRole(request, tenant.id, ["ADMIN", "MANAGER"]))) return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  const parsed = menuItemSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos del plato inválidos.", details: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;
  const item = await prisma.menuItem.create({
    data: {
      ...data,
      tenantId: tenant.id,
      description: data.description || null,
      imageUrl: data.imageUrl || null,
    },
  });
  return NextResponse.json(item, { status: 201 });
}

export async function PATCH(request: Request) {
  const parsed = itemUpdateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos del plato inválidos.", details: parsed.error.flatten() }, { status: 400 });
  }
  const item = await prisma.menuItem.update({
    where: { id: parsed.data.id },
    data: {
      ...parsed.data.data,
      description: parsed.data.data.description === "" ? null : parsed.data.data.description,
      imageUrl: parsed.data.data.imageUrl === "" ? null : parsed.data.data.imageUrl,
    },
  });
  return NextResponse.json(item);
}

export async function DELETE(request: Request) {
  const parsed = itemDeleteSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Identificador de plato inválido.", details: parsed.error.flatten() }, { status: 400 });
  }
  const item = await prisma.menuItem.update({
    where: { id: parsed.data.id },
    data: { available: false },
  });
  return NextResponse.json(item);
}
