import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { categorySchema } from "@/lib/validation";
import { requireTenantFromRequest, tenantApiError } from "@/lib/tenant";
import { requireRole } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  if (!(await requireRole(request, tenant.id, ["ADMIN", "MANAGER"]))) return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  const parsed = categorySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos de categoría inválidos.", details: parsed.error.flatten() }, { status: 400 });
  }
  const category = await prisma.category.create({ data: { ...parsed.data, tenantId: tenant.id } });
  return NextResponse.json(category, { status: 201 });
}
