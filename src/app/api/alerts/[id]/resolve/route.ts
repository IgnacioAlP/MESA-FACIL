import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { uuidSchema } from "@/lib/validation";
import { z } from "zod";
import { requireTenantFromRequest, tenantApiError } from "@/lib/tenant";
import { requireRole } from "@/lib/auth";

type RouteContext = { params: Promise<{ id: string }> };
const resolveSchema = z.object({});

export async function PATCH(request: NextRequest, context: RouteContext) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  if (!(await requireRole(request, tenant.id, ["ADMIN", "MANAGER", "KITCHEN", "WAITER"]))) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Identificador de alerta inválido." }, { status: 400 });
  }
  const body = await request.json().catch(() => ({}));
  if (!resolveSchema.safeParse(body).success) {
    return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
  }
  const alert = await prisma.tableAlert.update({
    where: { id, tenantId: tenant.id },
    data: { status: "RESOLVED" },
  });
  return NextResponse.json(alert);
}
