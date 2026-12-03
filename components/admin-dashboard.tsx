"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Tab = "imoveis" | "aparencia" | "equipe";
type PropertyRow = {
  id: string;
  tenant_id: string;
  slug: string;
  title: string;
  description: string;
  property_type: string;
  purpose: "venda" | "aluguel";
  price: number;
  bedrooms: number;
  bathrooms: number;
  parking_spaces: number;
  area_sqm: number;
  full_address: string;
  neighborhood: string | null;
  city: string;
  state: string;
  status: "draft" | "published" | "sold" | "rented" | "archived";
  featured: boolean;
  images?: string[];
};
type Tenant = { id: string; name: string; slug: string };
type Settings = { primary_color: string; accent_color: string; heading_font: string; body_font: string; hero_title: string; hero_subtitle: string; whatsapp: string | null; logo_url: string | null };

const currency = (value: number, purpose: string) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value) + (purpose === "aluguel" ? "/mês" : "");
const slugify = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function AdminDashboard() {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [tab, setTab] = useState<Tab>("imoveis");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [items, setItems] = useState<PropertyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PropertyRow | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [primary, setPrimary] = useState("#173f35");
  const [accent, setAccent] = useState("#d8a85c");
  const [heroTitle, setHeroTitle] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    if (!supabase) { setError("Supabase ainda não configurado. Adicione NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY nas variáveis de ambiente."); setLoading(false); return; }
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      router.replace("/login?next=/painel");
      return;
    }
    setEmail(user.email ?? "");
    const { data: member, error: memberError } = await supabase
      .from("tenant_members").select("tenant_id, role").eq("user_id", user.id).limit(1).maybeSingle();
    if (memberError) {
      setError("Não foi possível carregar sua imobiliária: " + memberError.message);
      setLoading(false);
      return;
    }
    if (!member) {
      setTenant(null);
      setLoading(false);
      return;
    }
    setRole(member.role);
    const [{ data: tenantData, error: tenantError }, { data: settingsData, error: settingsError }, { data: propertyData, error: propertyError }] = await Promise.all([
      supabase.from("tenants").select("id,name,slug").eq("id", member.tenant_id).single(),
      supabase.from("tenant_settings").select("primary_color,accent_color,heading_font,body_font,hero_title,hero_subtitle,whatsapp,logo_url").eq("tenant_id", member.tenant_id).single(),
      supabase.from("properties").select("*").eq("tenant_id", member.tenant_id).order("created_at", { ascending: false })
    ]);
    if (tenantError || propertyError || settingsError) {
      setError(tenantError?.message || propertyError?.message || settingsError?.message || "Falha ao carregar dados.");
      setLoading(false);
      return;
    }
    const properties = (propertyData ?? []) as PropertyRow[];
    const { data: imageRows } = properties.length ? await supabase.from("property_images").select("property_id,storage_path,sort_order").eq("tenant_id", member.tenant_id).order("sort_order") : { data: [] };
    const imagesByProperty = new Map<string, string[]>();
    (imageRows ?? []).forEach((row: { property_id: string; storage_path: string }) => {
      const url = supabase.storage.from("property-images").getPublicUrl(row.storage_path).data.publicUrl;
      imagesByProperty.set(row.property_id, [...(imagesByProperty.get(row.property_id) ?? []), url]);
    });
    setItems(properties.map((property) => ({ ...property, images: imagesByProperty.get(property.id) ?? [] })));
    setTenant(tenantData as Tenant);
    const s = settingsData as Settings;
    setSettings(s);
    setCompanyName(tenantData.name);
    setPrimary(s.primary_color);
    setAccent(s.accent_color);
    setHeroTitle(s.hero_title);
    setHeroSubtitle(s.hero_subtitle);
    setWhatsapp(s.whatsapp ?? "");
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => items.filter((item) => (item.title + " " + (item.neighborhood ?? "") + " " + item.city).toLowerCase().includes(search.toLowerCase())), [items, search]);

  async function signOut() {
    if (!supabase) { router.push("/login"); return; }
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function bootstrapTenant(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setError("Supabase não configurado."); return; }
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const slug = slugify(name);
    const phone = String(data.get("whatsapp") ?? "");
    const response = await fetch("/api/bootstrap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, slug, whatsapp: phone }) });
    const result = await response.json() as { error?: string };
    setBusy(false);
    if (!response.ok) {
      setError(result.error ?? "Não foi possível configurar a imobiliária.");
      return;
    }
    setNotice("Imobiliária criada. Seu acesso foi definido como proprietário.");
    await load();
  }

  async function createProperty(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!tenant || !supabase) { setError("Supabase não configurado."); return; }
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title") ?? "").trim();
    const purpose = String(data.get("purpose") ?? "venda") as "venda" | "aluguel";
    const rawFiles = data.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
    const slug = slugify(title) + "-" + crypto.randomUUID().slice(0, 6);
    const propertyPayload = {
      tenant_id: tenant.id,
      slug: editing?.slug ?? slug,
      title,
      description: String(data.get("description") ?? ""),
      property_type: String(data.get("property_type") ?? "casa"),
      purpose,
      price: Number(data.get("price")),
      bedrooms: Number(data.get("bedrooms") ?? 0),
      bathrooms: Number(data.get("bathrooms") ?? 0),
      parking_spaces: Number(data.get("parking_spaces") ?? 0),
      area_sqm: Number(data.get("area_sqm") ?? 0),
      full_address: String(data.get("full_address") ?? ""),
      neighborhood: String(data.get("neighborhood") ?? ""),
      city: String(data.get("city") ?? ""),
      state: String(data.get("state") ?? "").toUpperCase(),
      postal_code: String(data.get("postal_code") ?? ""),
      status: data.get("publish") === "on" ? "published" : "draft",
      published_at: data.get("publish") === "on" ? new Date().toISOString() : null
    };
    const { data: property, error: insertError } = editing
      ? await supabase.from("properties").update(propertyPayload).eq("id", editing.id).eq("tenant_id", tenant.id).select("*").single()
      : await supabase.from("properties").insert(propertyPayload).select("*").single();
    if (insertError || !property) {
      setBusy(false);
      setError(insertError?.message ?? "Não foi possível salvar o imóvel.");
      return;
    }
    const imageErrors: string[] = [];
    for (const [index, file] of rawFiles.entries()) {
      if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
        imageErrors.push(file.name + ": arquivo inválido ou acima de 10 MB");
        continue;
      }
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = tenant.id + "/" + property.id + "/" + crypto.randomUUID() + "." + extension;
      const { error: uploadError } = await supabase.storage.from("property-images").upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) {
        imageErrors.push(file.name + ": " + uploadError.message);
        continue;
      }
      const { error: imageRowError } = await supabase.from("property_images").insert({
        tenant_id: tenant.id, property_id: property.id, storage_path: path, alt_text: title, sort_order: index
      });
      if (imageRowError) imageErrors.push(file.name + ": " + imageRowError.message);
    }
    form.reset();
    setShowForm(false);
    setEditing(null);
    setBusy(false);
    setNotice(imageErrors.length ? "Imóvel salvo, mas algumas fotos falharam: " + imageErrors.join("; ") : "Imóvel salvo no banco de dados.");
    await load();
  }

  async function changeStatus(item: PropertyRow, next: PropertyRow["status"]) {
    if (!supabase) { setError("Supabase não configurado."); return; }
    setBusy(true);
    setError("");
    const { error: updateError } = await supabase.from("properties").update({
      status: next,
      published_at: next === "published" ? new Date().toISOString() : item.status === "published" ? null : undefined
    }).eq("id", item.id).eq("tenant_id", tenant?.id);
    setBusy(false);
    if (updateError) setError(updateError.message);
    else { setNotice("Status do imóvel atualizado."); await load(); }
  }

  async function deleteProperty(item: PropertyRow) {
    if (!tenant || !supabase || !window.confirm("Excluir definitivamente o imóvel \"" + item.title + "\"?")) return;
    setBusy(true);
    const { data: imageRows } = await supabase.from("property_images").select("storage_path").eq("property_id", item.id).eq("tenant_id", tenant.id);
    if (imageRows?.length) await supabase.storage.from("property-images").remove(imageRows.map((row) => row.storage_path));
    const { error: deleteError } = await supabase.from("properties").delete().eq("id", item.id).eq("tenant_id", tenant.id);
    setBusy(false);
    if (deleteError) setError(deleteError.message);
    else { setNotice("Imóvel excluído."); await load(); }
  }

  async function saveAppearance(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!tenant || !settings || !supabase) { setError("Supabase não configurado."); return; }
    setBusy(true);
    setError("");
    const { error: tenantError } = await supabase.from("tenants").update({ name: companyName }).eq("id", tenant.id);
    if (tenantError) {
      setBusy(false);
      setError(tenantError.message);
      return;
    }
    const { error: settingsError } = await supabase.from("tenant_settings").update({
      primary_color: primary, accent_color: accent, hero_title: heroTitle, hero_subtitle: heroSubtitle, whatsapp: whatsapp.replace(/\D/g, "")
    }).eq("tenant_id", tenant.id);
    setBusy(false);
    if (settingsError) setError(settingsError.message);
    else { setNotice("Identidade visual salva."); await load(); }
  }

  if (loading) return <main className="auth-loading"><span className="loading-mark">H</span><p>Carregando seu painel...</p></main>;

  if (error.includes("Supabase ainda não configurado")) return <main className="setup-page"><div className="setup-card"><span className="eyebrow">CONFIGURAÇÃO NECESSÁRIA</span><h1>Conecte seu banco de dados.</h1><p>{error}</p><p>Assim que criarmos o projeto Supabase e adicionarmos as chaves no Vercel, o login e o painel ficarão disponíveis.</p><Link className="button button-dark auth-submit" href="/">Voltar à vitrine</Link></div></main>;

  if (!tenant) return (
    <main className="setup-page">
      <div className="setup-card">
        <Link className="brand" href="/"><span className="brand-mark">H</span><span><strong>imobiliária</strong><small>PAINEL ADMINISTRATIVO</small></span></Link>
        <span className="eyebrow">PRIMEIRO ACESSO</span>
        <h1>Vamos configurar sua imobiliária.</h1>
        <p>Esta etapa cria a empresa e vincula sua conta como proprietária. Só pode ser feita uma vez nesta instalação.</p>
        <form onSubmit={bootstrapTenant}>
          <label className="form-label">Nome da imobiliária<input name="name" required minLength={2} placeholder="Ex.: Horizonte Imóveis" /></label>
          <label className="form-label">WhatsApp comercial<input name="whatsapp" placeholder="5534999999999" /></label>
          {error ? <div className="form-error">{error}</div> : null}
          <button className="button button-dark auth-submit" disabled={busy}>{busy ? "Configurando..." : "Criar minha imobiliária →"}</button>
        </form>
        <button className="text-button" onClick={signOut}>Sair da conta</button>
      </div>
    </main>
  );

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/" className="admin-brand"><span className="brand-mark">H</span><span><strong>{tenant.name}</strong><small>PAINEL IMOBILIÁRIO</small></span></Link>
        <div className="workspace-label">ESPAÇO DE TRABALHO</div>
        <div className="workspace-card"><span className="workspace-avatar">H</span><span><strong>{tenant.name}</strong><small>Conta ativa</small></span><span>⌄</span></div>
        <nav className="admin-nav">
          <span className="admin-nav-label">GERENCIAR</span>
          <button className={tab === "imoveis" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setTab("imoveis")}><span>▦</span> Imóveis <small>{items.length}</small></button>
          <button className={tab === "aparencia" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setTab("aparencia")}><span>◐</span> Aparência</button>
          <button className={tab === "equipe" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setTab("equipe")}><span>♙</span> Equipe</button>
        </nav>
        <div className="sidebar-bottom"><div className="help-card"><strong>Precisa de ajuda?</strong><p>Fale com nosso suporte se tiver dúvidas.</p><a href="mailto:suporte@plataforma.com">Falar com suporte ↗</a></div><Link href="/" className="back-to-site">↗ <span>Visualizar site público</span></Link><div className="profile-row"><span className="profile-avatar">IM</span><span><strong>{email}</strong><small>{role === "owner" ? "Proprietário" : "Funcionário"}</small></span><button className="icon-button" onClick={signOut} title="Sair">↪</button></div></div>
      </aside>
      <section className="admin-main">
        <header className="admin-topbar"><div className="mobile-admin-brand">{tenant.name.toUpperCase()} <span>· PAINEL</span></div><div className="breadcrumbs">{tenant.name} <span>/</span> {tab === "imoveis" ? "Imóveis" : tab === "aparencia" ? "Aparência" : "Equipe"}</div><div className="admin-top-actions"><span className="live-chip">CONECTADO AO BANCO</span><span className="profile-avatar small-avatar">IM</span></div></header>
        <div className="admin-content">
          {error ? <div className="form-error global-error">{error}</div> : null}
          {notice ? <div className="form-success global-success">{notice}<button onClick={() => setNotice("")}>×</button></div> : null}
          {tab === "imoveis" ? <>
            <div className="admin-page-heading"><div><span className="eyebrow">CATÁLOGO</span><h1>Seus imóveis</h1><p>Cadastre e atualize os anúncios que aparecem na sua vitrine.</p></div><button className="button button-dark" onClick={() => { setEditing(null); setShowForm(true); }}>＋ Novo imóvel</button></div>
            <div className="stats-grid"><div className="stat-card"><span>Total de imóveis</span><strong>{items.length}</strong><small>Em seu catálogo</small></div><div className="stat-card"><span>Publicados</span><strong>{items.filter((x) => x.status === "published").length}</strong><small>Visíveis na vitrine</small></div><div className="stat-card"><span>Venda</span><strong>{items.filter((x) => x.purpose === "venda").length}</strong><small>À venda</small></div><div className="stat-card"><span>Aluguel</span><strong>{items.filter((x) => x.purpose === "aluguel").length}</strong><small>Para alugar</small></div></div>
            <div className="table-toolbar"><div><h2>Todos os anúncios</h2><span>{filtered.length} imóveis</span></div><label className="table-search"><span>⌕</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome ou bairro" /></label></div>
            <div className="property-table-wrap"><table className="property-table"><thead><tr><th>IMÓVEL</th><th>FINALIDADE</th><th>PREÇO</th><th>STATUS</th><th>AÇÕES</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><div className="table-property">{item.images?.[0] ? <Image src={item.images[0]} alt="" width={64} height={48} unoptimized /> : <span className="table-placeholder">⌂</span>}<span><strong>{item.title}</strong><small>{item.neighborhood}, {item.city}</small></span></div></td><td><span className="type-label">{item.purpose === "venda" ? "Venda" : "Aluguel"}</span></td><td><strong>{currency(Number(item.price), item.purpose)}</strong></td><td><span className={item.status === "published" ? "status-label published" : "status-label draft"}><i />{item.status === "published" ? "Publicado" : item.status === "draft" ? "Rascunho" : item.status === "sold" ? "Vendido" : item.status === "rented" ? "Alugado" : "Arquivado"}</span></td><td><div className="row-actions"><button className="row-action" disabled={busy} onClick={() => { setEditing(item); setShowForm(true); }}>Editar</button>{item.status === "published" ? <button className="row-action" disabled={busy} onClick={() => changeStatus(item, "draft")}>Despublicar</button> : <button className="row-action" disabled={busy} onClick={() => changeStatus(item, "published")}>Publicar</button>}<button className="row-action danger-action" disabled={busy} onClick={() => deleteProperty(item)}>Excluir</button></div></td></tr>)}</tbody></table>{filtered.length === 0 ? <div className="table-empty">Nenhum imóvel cadastrado. Clique em “Novo imóvel” para começar.</div> : null}</div>
          </> : null}
          {tab === "aparencia" ? <>
            <div className="admin-page-heading"><div><span className="eyebrow">IDENTIDADE DA MARCA</span><h1>Aparência do site</h1><p>Personalize a vitrine da sua imobiliária.</p></div></div>
            <form className="appearance-layout" onSubmit={saveAppearance}><div className="appearance-form">
              <section className="settings-card"><h2>Informações da marca</h2><p>Textos exibidos na página inicial.</p><label className="form-label">Nome da imobiliária<input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required /></label><label className="form-label">Título principal<input value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} required /></label><label className="form-label">Subtítulo<input value={heroSubtitle} onChange={(e) => setHeroSubtitle(e.target.value)} /></label><label className="form-label">WhatsApp comercial<input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="5534999999999" /></label></section>
              <section className="settings-card"><h2>Cores da identidade</h2><p>Escolha as cores da sua marca.</p><div className="color-row"><label>Cor principal<div className="color-picker"><input type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} /><code>{primary.toUpperCase()}</code></div></label><label>Cor de destaque<div className="color-picker"><input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} /><code>{accent.toUpperCase()}</code></div></label></div></section>
              <button className="button button-dark" disabled={busy}>{busy ? "Salvando..." : "Salvar personalização →"}</button>
            </div><div className="appearance-preview"><div className="preview-heading"><span>PRÉVIA DO SITE</span><span className="preview-live"><i /> PRÉVIA</span></div><div className="preview-site" style={{ "--preview-primary": primary, "--preview-accent": accent } as React.CSSProperties}><div className="preview-nav"><strong>{tenant.name}</strong><span>Comprar　 Alugar　 Sobre</span></div><div className="preview-hero"><small>ENCONTRE SEU LUGAR</small><h3>{heroTitle}</h3><button>Buscar imóveis ↗</button></div><div className="preview-cards"><div /><div /><div /></div></div><p className="preview-caption">As configurações são salvas no banco e usadas pela vitrine pública.</p></div></form>
          </> : null}
          {tab === "equipe" ? <div className="settings-card team-card"><span className="eyebrow">ACESSOS</span><h2>Equipe da imobiliária</h2><p>O usuário atual está conectado como {role === "owner" ? "proprietário" : "funcionário"}. O convite e a gestão de novos acessos serão habilitados na próxima etapa de autenticação por convite.</p><div className="team-member"><span className="profile-avatar">IM</span><span><strong>{email}</strong><small>Conta autenticada</small></span><span className="role-pill owner-role">{role === "owner" ? "Proprietário" : "Funcionário"}</span></div></div> : null}
        </div>
      </section>
      {showForm ? <div className="modal-backdrop" role="presentation" onClick={() => !busy && setShowForm(false)}><div className="property-modal" role="dialog" aria-modal="true" aria-labelledby="new-property-title" onClick={(event) => event.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">NOVO ANÚNCIO</span><h2 id="new-property-title">{editing ? "Editar imóvel" : "Cadastrar imóvel"}</h2></div><button type="button" onClick={() => setShowForm(false)} className="modal-close" aria-label="Fechar">×</button></div><form onSubmit={createProperty} key={editing?.id ?? "new"}>
        <label className="form-label">Título do anúncio<input name="title" required defaultValue={editing?.title ?? ""} placeholder="Ex.: Casa com área gourmet" /></label>
        <div className="form-two"><label className="form-label">Finalidade<select name="purpose" defaultValue={editing?.purpose ?? "venda"}><option value="venda">Venda</option><option value="aluguel">Aluguel</option></select></label><label className="form-label">Tipo<select name="property_type" defaultValue={editing?.property_type ?? "casa"}><option value="casa">Casa</option><option value="apartamento">Apartamento</option><option value="sobrado">Sobrado</option><option value="terreno">Terreno</option><option value="comercial">Comercial</option><option value="rural">Rural</option><option value="outro">Outro</option></select></label></div>
        <div className="form-two"><label className="form-label">Preço (R$)<input name="price" type="number" min="0" step="0.01" required defaultValue={editing?.price ?? ""} placeholder="450000" /></label><label className="form-label">Área (m²)<input name="area_sqm" type="number" min="0" step="0.01" defaultValue={editing?.area_sqm ?? ""} placeholder="120" /></label></div>
        <label className="form-label">Descrição<textarea name="description" rows={3} defaultValue={editing?.description ?? ""} placeholder="Descreva os diferenciais do imóvel..." /></label>
        <label className="form-label">Endereço completo<input name="full_address" required defaultValue={editing?.full_address ?? ""} placeholder="Rua, número, bairro, cidade, estado e CEP" /></label>
        <div className="form-three"><label className="form-label">Bairro<input name="neighborhood" defaultValue={editing?.neighborhood ?? ""} /></label><label className="form-label">Cidade<input name="city" required defaultValue={editing?.city ?? ""} /></label><label className="form-label">UF<input name="state" required minLength={2} maxLength={2} defaultValue={editing?.state ?? ""} /></label></div>
        <label className="form-label">CEP<input name="postal_code" defaultValue="" placeholder="00000-000" /></label>
        <div className="form-three"><label className="form-label">Quartos<input name="bedrooms" type="number" min="0" defaultValue={editing?.bedrooms ?? 0} /></label><label className="form-label">Banheiros<input name="bathrooms" type="number" min="0" defaultValue={editing?.bathrooms ?? 0} /></label><label className="form-label">Vagas<input name="parking_spaces" type="number" min="0" defaultValue={editing?.parking_spaces ?? 0} /></label></div>
        <label className="form-label">Fotografias (até 10 MB cada)<div className="upload-placeholder"><span>⇧</span><strong>Selecionar fotos</strong><small>JPG, PNG, WebP ou AVIF</small><input name="photos" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple /></div></label>
        <label className="publish-check"><input type="checkbox" name="publish" defaultChecked={editing ? editing.status === "published" : true} /> Publicar imediatamente na vitrine</label>
        {error ? <div className="form-error">{error}</div> : null}
        <div className="modal-actions"><button type="button" className="button button-outline" disabled={busy} onClick={() => { setShowForm(false); setEditing(null); }}>Cancelar</button><button type="submit" className="button button-dark" disabled={busy}>{busy ? "Salvando..." : editing ? "Salvar alterações" : "Salvar imóvel"}</button></div>
      </form></div></div> : null}
    </main>
  );
}