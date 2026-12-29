import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { tableNumberSchema } from "@/lib/validation";
import { requireTenantFromRequest, tenantApiError } from "@/lib/tenant";

type RouteContext = { params: Promise<{ tableNumber: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const tenant = await requireTenantFromRequest(request);
  if (!tenant) return tenantApiError();
  const { tableNumber: rawNumber } = await context.params;
  const parsed = tableNumberSchema.safeParse(rawNumber);
  if (!parsed.success) {
    return NextResponse.json({ error: "Número de mesa inválido." }, { status: 400 });
  }
  const table = await prisma.table.findUnique({ where: { tenantId_number: { tenantId: tenant.id, number: parsed.data } } });
  if (!table || !table.active) {
    return NextResponse.json({ error: "Mesa no encontrada o inactiva." }, { status: 404 });
  }
  const configuredBaseUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host");
  const protocol = forwardedProto?.endsWith(":") ? forwardedProto : forwardedProto ? `${forwardedProto}:` : (host?.includes("localhost") ? "http:" : "https:");
  const baseUrl = configuredBaseUrl || (host ? `${protocol}//${host}` : null);
  if (!baseUrl) {
    return NextResponse.json({ error: "No se pudo determinar la URL pública de la aplicación." }, { status: 500 });
  }
  const image = await QRCode.toBuffer(`${baseUrl.replace(/\/$/, "")}/${tenant.slug}/mesa/${table.number}`, {
    type: "png",
    width: 720,
    margin: 2,
    color: { dark: "#20251f", light: "#ffffff" },
  });
  return new NextResponse(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `inline; filename="mesa-facil-${table.number}.png"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
