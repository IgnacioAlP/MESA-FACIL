import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const tenantSlug = new URL(request.url).searchParams.get("tenant");
  const tenant = tenantSlug ? await prisma.tenant.findFirst({ where: { slug: tenantSlug, active: true } }) : null;
  if (!tenant) return NextResponse.json({ authenticated: false });
  const user = await requireAdminSession(request, tenant.id);
  return NextResponse.json({
    authenticated: Boolean(user),
    role: user?.role ?? null,
  });
}
