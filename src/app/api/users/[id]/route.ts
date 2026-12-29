import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { requireTenantFromRequest, tenantApiError } from "@/lib/tenant";

const patchSchema = z.object({
  role: z.enum(["ADMIN", "MANAGER", "KITCHEN", "WAITER"]).optional(),
  active: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, "Debe incluir al menos un campo.");
type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  const actor = await requireRole(request, tenant.id, ["ADMIN"]);
  if (!actor) return NextResponse.json({ error: "Solo un administrador puede modificar usuarios." }, { status: 403 });
  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Datos de usuario inválidos." }, { status: 400 });
  const { id } = await context.params;
  const user = await prisma.tenantUser.findFirst({ where: { id, tenantId: tenant.id } });
  if (!user) return NextResponse.json({ error: "Usuario no encontrado." }, { status: 404 });
  if (user.id === actor.id && parsed.data.active === false) {
    return NextResponse.json({ error: "No puedes desactivar tu propia cuenta." }, { status: 409 });
  }
  const updated = await prisma.tenantUser.update({
    where: { id: user.id },
    data: parsed.data,
    select: { id: true, email: true, role: true, active: true, createdAt: true },
  });
  return NextResponse.json(updated);
}
