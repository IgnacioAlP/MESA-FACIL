import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { getTableBill } from "@/lib/bill";
import { tableNumberSchema } from "@/lib/validation";
import { requireTenantFromRequest, tenantApiError } from "@/lib/tenant";

type RouteContext = { params: Promise<{ tableNumber: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  if (!(await requireRole(request, tenant.id, ["ADMIN", "MANAGER", "WAITER"]))) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const { tableNumber: rawNumber } = await context.params;
  const parsed = tableNumberSchema.safeParse(rawNumber);
  if (!parsed.success) {
    return NextResponse.json({ error: "Número de mesa inválido." }, { status: 400 });
  }
  const table = await prisma.table.findUnique({
    where: { tenantId_number: { tenantId: tenant.id, number: parsed.data } },
  });
  if (!table) return NextResponse.json({ error: "Mesa no encontrada." }, { status: 404 });
  return NextResponse.json({
    table: { id: table.id, number: table.number, label: table.label },
    bill: await getTableBill(tenant.id, table.id),
  });
}
