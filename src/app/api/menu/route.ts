import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTenantFromRequest, tenantApiError } from "@/lib/tenant";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  const categories = await prisma.category.findMany({
    where: { tenantId: tenant.id },
    orderBy: { sortOrder: "asc" },
    include: {
      items: {
        orderBy: { name: "asc" },
      },
    },
  });
  return NextResponse.json(categories);
}
