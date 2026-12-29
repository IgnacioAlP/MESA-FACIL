import { redirect } from "next/navigation";
import { requirePlatformAdminForPage } from "@/lib/platform-auth";
import { PlatformPanel } from "@/components/platform-panel";

export default async function PlatformPage() {
  if (!(await requirePlatformAdminForPage())) redirect("/platform/login");
  return <PlatformPanel />;
}
