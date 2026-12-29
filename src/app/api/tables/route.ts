import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { tableCreateSchema } from "@/lib/validation";
import { requireTenantFromRequest, tenantApiError } from "@/lib/tenant";
import { requireAdminSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  const tables = await prisma.table.findMany({ where: { tenantId: tenant.id }, orderBy: { number: "asc" } });
  return NextResponse.json(tables);
}

export async function POST(request: NextRequest) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  if (!(await requireAdminSession(request, tenant.id))) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const parsed = tableCreateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos de mesa inválidos.", details: parsed.error.flatten() }, { status: 400 });
  }
  const { number, label } = parsed.data;
  const table = await prisma.table.create({
    data: { tenantId: tenant.id, number, label: label || `Mesa ${number}` },
  });
  return NextResponse.json(table, { status: 201 });
}
