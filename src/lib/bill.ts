import { prisma } from "@/lib/prisma";

export async function getTableBill(tenantId: string, tableId: string) {
  const orders = await prisma.order.findMany({
    where: {
      tenantId,
      tableId,
      status: { not: "CANCELLED" },
    },
    orderBy: { createdAt: "asc" },
    include: {
      items: {
        orderBy: { id: "asc" },
        include: { menuItem: { select: { name: true } } },
      },
    },
  });

  const total = orders.reduce((sum, order) => sum + Number(order.total), 0);
  return {
    orderCount: orders.length,
    total,
    orders: orders.map((order) => ({
      id: order.id,
      customerName: order.customerName,
      status: order.status,
      createdAt: order.createdAt,
      total: Number(order.total),
      items: order.items.map((item) => ({
        id: item.id,
        name: item.menuItem.name,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        notes: item.notes,
      })),
    })),
  };
}
