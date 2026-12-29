import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function getTenant(slug: string) {
  return prisma.tenant.findFirst({
    where: { slug, active: true },
  });
}

export function tenantApiError(message = "Tenant no encontrado.", status = 404) {
  return NextResponse.json({ error: message }, { status });
}

export function tenantFromRequest(request: NextRequest) {
  return request.headers.get("x-tenant-slug") || new URL(request.url).searchParams.get("tenant");
}

export async function requireTenantFromRequest(request: NextRequest) {
  const slug = tenantFromRequest(request);
  if (!slug) return null;
  return getTenant(slug);
}
