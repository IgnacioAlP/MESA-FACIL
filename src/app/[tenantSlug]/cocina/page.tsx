import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSessionForTenant } from "@/lib/auth";
import { KitchenBoard } from "@/components/kitchen-board";

export default async function TenantKitchenPage({ params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params;
  const tenant = await prisma.tenant.findFirst({ where: { slug: tenantSlug, active: true } });
  if (!tenant) redirect("/");
  const user = await requireSessionForTenant(tenant.id);
  if (!user) redirect(`/${tenantSlug}/login`);
  if (!["ADMIN", "MANAGER", "KITCHEN", "WAITER"].includes(user.role)) redirect(`/${tenantSlug}/login`);
  return <KitchenBoard tenantSlug={tenantSlug} role={user.role} />;
}
