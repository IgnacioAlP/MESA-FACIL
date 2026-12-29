import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { orderStatusSchema, uuidSchema } from "@/lib/validation";
import { requireTenantFromRequest, tenantApiError } from "@/lib/tenant";
import { requireRole } from "@/lib/auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  if (!(await requireRole(request, tenant.id, ["ADMIN", "MANAGER", "KITCHEN"]))) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Identificador de pedido inválido." }, { status: 400 });
  }
  const parsed = orderStatusSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Estado inválido.", details: parsed.error.flatten() }, { status: 400 });
  }
  const existing = await prisma.order.findFirst({ where: { id, tenantId: tenant.id }, select: { status: true } });
  if (!existing) return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });

  const allowed: Record<string, string[]> = {
    PENDING: ["PREPARING", "CANCELLED"],
    PREPARING: ["READY", "CANCELLED"],
    READY: ["DELIVERED", "CANCELLED"],
    DELIVERED: [],
    CANCELLED: [],
  };
  if (!allowed[existing.status].includes(parsed.data.status)) {
    return NextResponse.json({ error: "Transición de estado no permitida." }, { status: 409 });
  }
  const order = await prisma.order.update({
    where: { id, tenantId: tenant.id },
    data: { status: parsed.data.status },
  });
  return NextResponse.json(order);
}
