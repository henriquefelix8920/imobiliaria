import { redirect } from "next/navigation";
import PlatformAdmin from "@/components/platform-admin";
import { getPlatformAdminContext } from "@/lib/supabase/platform-admin";

export const dynamic = "force-dynamic";

export default async function PlatformAdminPage() {
  const context = await getPlatformAdminContext();

  if (!context.user) redirect("/login?next=/central");
  if (!context.allowed) redirect("/painel");

  return <PlatformAdmin email={context.user.email ?? ""} />;
}
