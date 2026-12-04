import { NextResponse, type NextRequest } from "next/server";
import { getPlatformAdminContext } from "@/lib/supabase/platform-admin";

function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-+$/g, "");
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function normalizeDomain(value: string) {
  const domain = value.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].replace(/:\d+$/, "").replace(/\.$/, "");
  if (!domain || domain.length > 253 || !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) return null;
  return domain;
}

async function findAuthUserByEmail(admin: any, email: string) {
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const found = data.users.find((item: { email?: string }) => item.email?.toLowerCase() === email);
    if (found) return found;
    if (data.users.length < 1000) break;
  }
  return null;
}

async function linkOwner(admin: any, tenantId: string, email: string, redirectTo: string) {
  let owner = await findAuthUserByEmail(admin, email);
  let inviteSent = false;

  if (!owner) {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo });
    if (error) throw error;
    owner = data.user;
    inviteSent = true;
  }

  if (!owner?.id) throw new Error("Não foi possível localizar ou convidar o responsável.");

  const { data: existingMembership, error: membershipLookupError } = await admin
    .from("tenant_members")
    .select("tenant_id")
    .eq("user_id", owner.id)
    .limit(1)
    .maybeSingle();

  if (membershipLookupError) throw membershipLookupError;
  if (existingMembership && existingMembership.tenant_id !== tenantId) {
    throw new Error("Este e-mail já pertence a outra imobiliária. Use um e-mail exclusivo para este cliente.");
  }

  const { error: memberError } = await admin
    .from("tenant_members")
    .upsert({ tenant_id: tenantId, user_id: owner.id, role: "owner" }, { onConflict: "tenant_id,user_id" });

  if (memberError) throw memberError;
  return { inviteSent, ownerLinked: true };
}

export async function GET() {
  try {
    const context = await getPlatformAdminContext();
    if (!context.user) return NextResponse.json({ error: "Faça login para continuar." }, { status: 401 });
    if (!context.allowed || !context.admin) return NextResponse.json({ error: "Acesso restrito ao administrador da plataforma." }, { status: 403 });

    const { data, error } = await context.admin
      .from("tenants")
      .select("id,name,slug,status,created_at,tenant_domains(domain,verified_at,is_primary),tenant_members(user_id,role),properties(id)")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const tenants = (data ?? []).map((tenant: any) => ({
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      status: tenant.status,
      created_at: tenant.created_at,
      domains: tenant.tenant_domains ?? [],
      ownerCount: (tenant.tenant_members ?? []).filter((member: any) => member.role === "owner").length,
      memberCount: (tenant.tenant_members ?? []).length,
      propertyCount: (tenant.properties ?? []).length
    }));

    return NextResponse.json({ tenants });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível carregar as imobiliárias.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const context = await getPlatformAdminContext();
  if (!context.user) return NextResponse.json({ error: "Faça login para continuar." }, { status: 401 });
  if (!context.allowed || !context.admin) return NextResponse.json({ error: "Acesso restrito ao administrador da plataforma." }, { status: 403 });

  let createdTenantId: string | null = null;

  try {
    const body = await request.json() as {
      name?: string;
      slug?: string;
      ownerEmail?: string;
      whatsapp?: string;
      domain?: string;
      action?: string;
      tenantId?: string;
    };

    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const redirectTo = origin.replace(/\/$/, "") + "/auth/callback";

    if (body.action === "invite_owner") {
      const tenantId = String(body.tenantId ?? "");
      const ownerEmail = String(body.ownerEmail ?? "").trim().toLowerCase();
      if (!/^[0-9a-f-]{36}$/i.test(tenantId)) return NextResponse.json({ error: "Imobiliária inválida." }, { status: 400 });
      if (!validEmail(ownerEmail)) return NextResponse.json({ error: "Informe um e-mail válido para o responsável." }, { status: 400 });

      const { data: tenant, error: tenantError } = await context.admin
        .from("tenants").select("id").eq("id", tenantId).maybeSingle();
      if (tenantError) throw tenantError;
      if (!tenant) return NextResponse.json({ error: "Imobiliária não encontrada." }, { status: 404 });

      const { data: ownerMembership, error: ownerLookupError } = await context.admin
        .from("tenant_members").select("id").eq("tenant_id", tenantId).eq("role", "owner").limit(1).maybeSingle();
      if (ownerLookupError) throw ownerLookupError;
      if (ownerMembership) return NextResponse.json({ error: "Esta imobiliária já possui um proprietário." }, { status: 409 });

      const result = await linkOwner(context.admin, tenantId, ownerEmail, redirectTo);
      return NextResponse.json({ ok: true, ...result, message: result.inviteSent ? "Convite enviado ao responsável." : "Responsável vinculado à imobiliária." });
    }

    const name = String(body.name ?? "").trim();
    const slug = slugify(String(body.slug ?? name)) || slugify(name);
    const ownerEmail = String(body.ownerEmail ?? "").trim().toLowerCase();
    const whatsapp = String(body.whatsapp ?? "").replace(/\D/g, "");
    const domainInput = String(body.domain ?? "").trim();
    const domain = domainInput ? normalizeDomain(domainInput) : null;

    if (name.length < 2 || name.length > 100 || slug.length < 2) {
      return NextResponse.json({ error: "Informe um nome válido para a imobiliária." }, { status: 400 });
    }
    if (ownerEmail && !validEmail(ownerEmail)) {
      return NextResponse.json({ error: "O e-mail do responsável não é válido." }, { status: 400 });
    }
    if (domainInput && !domain) {
      return NextResponse.json({ error: "Informe somente um domínio válido, por exemplo: imobiliaria.com.br." }, { status: 400 });
    }

    const { data: tenant, error: tenantError } = await context.admin
      .from("tenants")
      .insert({ name, slug, status: "active" })
      .select("id")
      .single();

    if (tenantError || !tenant) throw tenantError ?? new Error("Não foi possível criar a imobiliária.");
    createdTenantId = tenant.id;

    const { error: settingsError } = await context.admin
      .from("tenant_settings")
      .insert({ tenant_id: tenant.id, whatsapp: whatsapp || null });
    if (settingsError) throw settingsError;

    if (domain) {
      const { error: domainError } = await context.admin
        .from("tenant_domains")
        .insert({ tenant_id: tenant.id, domain, is_primary: true, verified_at: null });
      if (domainError) throw domainError;
    }

    let ownerResult = { inviteSent: false, ownerLinked: false };
    if (ownerEmail) ownerResult = await linkOwner(context.admin, tenant.id, ownerEmail, redirectTo);

    return NextResponse.json({
      ok: true,
      tenantId: tenant.id,
      ...ownerResult,
      message: ownerResult.inviteSent
        ? "Imobiliária criada e convite enviado ao responsável."
        : ownerResult.ownerLinked
          ? "Imobiliária criada e responsável vinculado."
          : "Imobiliária criada. Falta definir o responsável."
    });
  } catch (error) {
    if (createdTenantId) {
      await context.admin.from("tenants").delete().eq("id", createdTenantId);
    }
    const message = error instanceof Error ? error.message : "Não foi possível criar a imobiliária.";
    const status = /já pertence|já existe|duplicate key/i.test(message) ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const context = await getPlatformAdminContext();
    if (!context.user) return NextResponse.json({ error: "Faça login para continuar." }, { status: 401 });
    if (!context.allowed || !context.admin) return NextResponse.json({ error: "Acesso restrito ao administrador da plataforma." }, { status: 403 });

    const body = await request.json() as { tenantId?: string; status?: string };
    const tenantId = String(body.tenantId ?? "");
    const status = String(body.status ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(tenantId) || !["active", "suspended"].includes(status)) {
      return NextResponse.json({ error: "Dados inválidos para atualizar a imobiliária." }, { status: 400 });
    }

    const { data, error } = await context.admin
      .from("tenants").update({ status }).eq("id", tenantId).select("id,status").single();
    if (error) throw error;
    return NextResponse.json({ ok: true, tenant: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível atualizar a imobiliária.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
