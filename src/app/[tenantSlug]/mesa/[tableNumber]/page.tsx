import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CustomerMenu } from "@/components/customer-menu";
import { tableNumberSchema } from "@/lib/validation";

export default async function TenantTablePage({ params }: { params: Promise<{ tenantSlug: string; tableNumber: string }> }) {
  const { tenantSlug, tableNumber: rawNumber } = await params;
  const parsed = tableNumberSchema.safeParse(rawNumber);
  if (!parsed.success) notFound();
  const tenant = await prisma.tenant.findFirst({ where: { slug: tenantSlug, active: true } });
  if (!tenant) notFound();
  const [table, categories] = await Promise.all([
    prisma.table.findUnique({ where: { tenantId_number: { tenantId: tenant.id, number: parsed.data } } }),
    prisma.category.findMany({
      where: { tenantId: tenant.id },
      orderBy: { sortOrder: "asc" },
      include: { items: { where: { tenantId: tenant.id, available: true }, orderBy: { name: "asc" } } },
    }),
  ]);
  if (!table || !table.active) notFound();
  const menu = categories.map((category) => ({
    id: category.id,
    name: category.name,
    items: category.items.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      price: Number(item.price),
      imageUrl: item.imageUrl,
    })),
  }));
  return <CustomerMenu tenantSlug={tenant.slug} tableNumber={table.number} categories={menu} />;
}
