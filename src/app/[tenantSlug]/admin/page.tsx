import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSessionForTenant } from "@/lib/auth";
import { AdminPanel } from "@/components/admin-panel";

export default async function TenantAdminPage({ params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params;
  const tenant = await prisma.tenant.findFirst({ where: { slug: tenantSlug, active: true } });
  if (!tenant) redirect("/");
  const user = await requireSessionForTenant(tenant.id);
  if (!user) redirect(`/${tenantSlug}/login`);
  if (!["ADMIN", "MANAGER"].includes(user.role)) redirect(`/${tenantSlug}/cocina`);
  return <AdminPanel tenantSlug={tenantSlug} role={user.role} />;
}
