import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdminSessionForTenant } from "@/lib/auth";
import { KitchenBoard } from "@/components/kitchen-board";

export default async function TenantKitchenPage({ params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params;
  const tenant = await prisma.tenant.findFirst({ where: { slug: tenantSlug, active: true } });
  if (!tenant) redirect("/");
  if (!(await requireAdminSessionForTenant(tenant.id))) redirect(`/${tenantSlug}/login`);
  return <KitchenBoard tenantSlug={tenantSlug} />;
}
