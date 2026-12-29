import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdminSessionForTenant } from "@/lib/auth";
import { AdminPanel } from "@/components/admin-panel";

export default async function TenantAdminPage({ params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params;
  const tenant = await prisma.tenant.findFirst({ where: { slug: tenantSlug, active: true } });
  if (!tenant) redirect("/");
  if (!(await requireAdminSessionForTenant(tenant.id))) redirect(`/${tenantSlug}/login`);
  return <AdminPanel tenantSlug={tenantSlug} />;
}
