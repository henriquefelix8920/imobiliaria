import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function getPlatformAdminContext() {
  const userClient = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await userClient.auth.getUser();

  if (authError || !user) {
    return { user: null, admin: null, allowed: false as const };
  }

  const admin = createSupabaseAdminClient();
  const { data: access, error: accessError } = await admin
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (accessError) {
    throw new Error("Não foi possível validar o acesso de administrador da plataforma.");
  }

  return { user, admin, allowed: Boolean(access) as boolean };
}
