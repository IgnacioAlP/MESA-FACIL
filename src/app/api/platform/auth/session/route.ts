import { NextRequest, NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/platform-auth";

export async function GET(request: NextRequest) {
  const admin = await requirePlatformAdmin(request);
  return NextResponse.json({ authenticated: Boolean(admin), email: admin?.email ?? null });
}
