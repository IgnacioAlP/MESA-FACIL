import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { alertCreateSchema } from "@/lib/validation";
import { requireTenantFromRequest, tenantApiError } from "@/lib/tenant";
import { requireRole } from "@/lib/auth";
import { getTableBill } from "@/lib/bill";

export async function GET(request: NextRequest) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  if (!(await requireRole(request, tenant.id, ["ADMIN", "MANAGER", "KITCHEN", "WAITER"]))) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const alerts = await prisma.tableAlert.findMany({
    where: { tenantId: tenant.id, status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    include: { table: true },
  });
  const billAlertTables = alerts.filter((alert) => alert.type === "REQUEST_BILL").map((alert) => alert.tableId);
  const billSummaries = await Promise.all(
    billAlertTables.map(async (tableId) => [tableId, await getTableBill(tenant.id, tableId)] as const),
  );
  const billsByTable = new Map(billSummaries);
  return NextResponse.json(alerts.map((alert) => ({
    ...alert,
    bill: alert.type === "REQUEST_BILL" ? billsByTable.get(alert.tableId) : undefined,
  })));
}

export async function POST(request: NextRequest) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  const parsed = alertCreateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos de alerta inválidos.", details: parsed.error.flatten() }, { status: 400 });
  }
  const table = await prisma.table.findUnique({ where: { tenantId_number: { tenantId: tenant.id, number: parsed.data.tableNumber } } });
  if (!table || !table.active) {
    return NextResponse.json({ error: "La mesa no existe o está inactiva." }, { status: 404 });
  }
  const alert = await prisma.tableAlert.create({
    data: { tenantId: tenant.id, tableId: table.id, type: parsed.data.type },
    include: { table: true },
  });
  return NextResponse.json(alert, { status: 201 });
}
