import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { orderCreateSchema } from "@/lib/validation";
import { requireTenantFromRequest, tenantApiError } from "@/lib/tenant";
import { requireRole } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  if (!(await requireRole(request, tenant.id, ["ADMIN", "MANAGER", "KITCHEN", "WAITER"]))) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  const orders = await prisma.order.findMany({
    where: { tenantId: tenant.id, status: { in: ["PENDING", "PREPARING", "READY"] } },
    orderBy: { createdAt: "asc" },
    include: {
      table: true,
      items: { include: { menuItem: true } },
    },
  });
  return NextResponse.json(orders);
}

export async function POST(request: NextRequest) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  const parsed = orderCreateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "El pedido contiene datos inválidos.", details: parsed.error.flatten() }, { status: 400 });
  }

  const { tableNumber, customerName, items } = parsed.data;
  const table = await prisma.table.findUnique({ where: { tenantId_number: { tenantId: tenant.id, number: tableNumber } } });
  if (!table || !table.active) {
    return NextResponse.json({ error: "La mesa no existe o está inactiva." }, { status: 404 });
  }

  const menuItemIds = [...new Set(items.map((item) => item.menuItemId))];
  const menuItems = await prisma.menuItem.findMany({
    where: { tenantId: tenant.id, id: { in: menuItemIds }, available: true },
  });
  if (menuItems.length !== menuItemIds.length) {
    return NextResponse.json({ error: "Uno o más productos ya no están disponibles." }, { status: 409 });
  }

  const byId = new Map(menuItems.map((item) => [item.id, item]));
  const totalCents = items.reduce((sum, item) => {
    return sum + Math.round(Number(byId.get(item.menuItemId)!.price) * 100) * item.quantity;
  }, 0);

  const order = await prisma.order.create({
    data: {
      tableId: table.id,
      tenantId: tenant.id,
      customerName: customerName || null,
      total: (totalCents / 100).toFixed(2),
      items: {
        create: items.map((item) => ({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          unitPrice: byId.get(item.menuItemId)!.price,
          notes: item.notes || null,
        })),
      },
    },
    include: { table: true, items: { include: { menuItem: true } } },
  });
  return NextResponse.json(order, { status: 201 });
}
