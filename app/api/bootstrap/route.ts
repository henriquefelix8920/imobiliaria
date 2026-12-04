import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function POST(request: NextRequest) {
  try {
    const userClient = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Faça login antes de configurar a imobiliária." }, { status: 401 });

    const body = await request.json() as { name?: string; slug?: string; whatsapp?: string };
    const name = String(body.name ?? "").trim();
    const slug = slugify(String(body.slug ?? name));
    const whatsapp = String(body.whatsapp ?? "").replace(/\D/g, "");
    if (name.length < 2 || slug.length < 2) return NextResponse.json({ error: "Informe um nome válido para a imobiliária." }, { status: 400 });

    const admin = createSupabaseAdminClient();
    const { count, error: countError } = await admin.from("tenants").select("id", { count: "exact", head: true });
    if (countError) throw countError;
    if ((count ?? 0) > 0) return NextResponse.json({ error: "A configuração inicial já foi realizada neste banco de dados." }, { status: 409 });

    const { data: tenant, error: tenantError } = await admin.from("tenants").insert({ name, slug }).select("id").single();
    if (tenantError || !tenant) throw tenantError ?? new Error("Falha ao criar a imobiliária.");

    const { error: memberError } = await admin.from("tenant_members").insert({ tenant_id: tenant.id, user_id: user.id, role: "owner" });
    if (memberError) {
      await admin.from("tenants").delete().eq("id", tenant.id);
      throw memberError;
    }

    const { error: settingsError } = await admin.from("tenant_settings").insert({ tenant_id: tenant.id, whatsapp: whatsapp || null });
    if (settingsError) {
      await admin.from("tenants").delete().eq("id", tenant.id);
      throw settingsError;
    }

    const { count: platformAdminCount, error: platformAdminCountError } = await admin
      .from("platform_admins")
      .select("user_id", { count: "exact", head: true });
    if (platformAdminCountError) {
      await admin.from("tenants").delete().eq("id", tenant.id);
      throw platformAdminCountError;
    }

    if ((platformAdminCount ?? 0) === 0) {
      const { error: platformAdminError } = await admin
        .from("platform_admins")
        .insert({ user_id: user.id });
      if (platformAdminError) {
        await admin.from("tenants").delete().eq("id", tenant.id);
        throw platformAdminError;
      }
    }

    return NextResponse.json({ ok: true, tenantId: tenant.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro inesperado ao configurar a imobiliária.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}