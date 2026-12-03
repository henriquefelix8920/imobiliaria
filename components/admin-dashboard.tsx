"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { demoCompany, demoProperties, formatCurrency, type Property, type Purpose } from "@/lib/demo-data";

type Tab = "imoveis" | "aparencia" | "equipe";

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>("imoveis");
  const [items, setItems] = useState<Property[]>(demoProperties);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [themeColor, setThemeColor] = useState(demoCompany.primaryColor);
  const [accentColor, setAccentColor] = useState(demoCompany.accentColor);
  const [heroTitle, setHeroTitle] = useState(demoCompany.heroTitle);
  const [companyName, setCompanyName] = useState(demoCompany.name);
  const [notice, setNotice] = useState("Prévia visual: as alterações ainda não são salvas no servidor.");
  const visible = useMemo(() => items.filter((item) => (item.title + " " + item.neighborhood).toLowerCase().includes(search.toLowerCase())), [items, search]);

  function addProperty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") || "").trim();
    if (!title) return;
    const purpose = String(data.get("purpose") || "venda") as Purpose;
    const price = Number(data.get("price") || 0);
    const address = String(data.get("address") || "Endereço a completar");
    const property: Property = {
      id: "novo-" + Date.now().toString().slice(-5),
      slug: "novo-imovel-" + Date.now().toString().slice(-5),
      title,
      purpose,
      price,
      type: String(data.get("type") || "Casa"),
      bedrooms: Number(data.get("bedrooms") || 0),
      bathrooms: Number(data.get("bathrooms") || 0),
      parking: Number(data.get("parking") || 0),
      area: Number(data.get("area") || 0),
      fullAddress: address,
      neighborhood: address.split(",")[1]?.trim() || "A informar",
      city: "Frutal",
      state: "MG",
      description: "Descrição demonstrativa. Preencha os detalhes do imóvel no cadastro definitivo.",
      image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85",
      images: ["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85"],
      status: "rascunho"
    };
    setItems((current) => [property, ...current]);
    setShowForm(false);
    setNotice("Imóvel adicionado à prévia local. Conectaremos a gravação ao Supabase na próxima etapa.");
    event.currentTarget.reset();
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/" className="admin-brand"><span className="brand-mark">H</span><span><strong>horizonte</strong><small>PAINEL IMOBILIÁRIO</small></span></Link>
        <div className="workspace-label">ESPAÇO DE TRABALHO</div>
        <div className="workspace-card"><span className="workspace-avatar">H</span><span><strong>{companyName}</strong><small>Plano de demonstração</small></span><span>⌄</span></div>
        <nav className="admin-nav">
          <span className="admin-nav-label">GERENCIAR</span>
          <button className={tab === "imoveis" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setTab("imoveis")}><span>▦</span> Imóveis <small>{items.length}</small></button>
          <button className={tab === "aparencia" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setTab("aparencia")}><span>◐</span> Aparência</button>
          <button className={tab === "equipe" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setTab("equipe")}><span>♙</span> Equipe</button>
        </nav>
        <div className="sidebar-bottom"><div className="help-card"><strong>Precisa de ajuda?</strong><p>Estamos aqui para ajudar você a aproveitar o painel.</p><a href="mailto:suporte@plataforma.com">Falar com suporte ↗</a></div><Link href="/" className="back-to-site">↗ <span>Visualizar site público</span></Link><div className="profile-row"><span className="profile-avatar">MC</span><span><strong>Mariana Costa</strong><small>Proprietária · demonstração</small></span><span>⋯</span></div></div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar"><div className="mobile-admin-brand">HORIZONTE <span>· PAINEL</span></div><div className="breadcrumbs">Horizonte Imóveis <span>/</span> {tab === "imoveis" ? "Imóveis" : tab === "aparencia" ? "Aparência" : "Equipe"}</div><div className="admin-top-actions"><span className="demo-chip">MODO DEMONSTRAÇÃO</span><button className="top-icon" aria-label="Notificações">♧</button><span className="profile-avatar small-avatar">MC</span></div></header>
        <div className="admin-content">
          <div className="demo-alert"><span>ⓘ</span><div><strong>Prévia do produto — sem conexão com o banco de dados</strong><p>Os cadastros e ajustes desta tela ficam apenas na memória enquanto você navega. Não utilize dados reais ainda.</p></div></div>
          {tab === "imoveis" ? (
            <>
              <div className="admin-page-heading"><div><span className="eyebrow">CATÁLOGO</span><h1>Seus imóveis</h1><p>Gerencie os anúncios que aparecem no seu site.</p></div><button className="button button-dark" onClick={() => setShowForm(true)}>＋ Novo imóvel</button></div>
              <div className="stats-grid"><div className="stat-card"><span>Total de imóveis</span><strong>{items.length}</strong><small>Em seu catálogo</small></div><div className="stat-card"><span>Publicados</span><strong>{items.filter((item) => item.status === "publicado").length}</strong><small>Visíveis na vitrine</small></div><div className="stat-card"><span>Venda</span><strong>{items.filter((item) => item.purpose === "venda").length}</strong><small>Oportunidades de compra</small></div><div className="stat-card"><span>Aluguel</span><strong>{items.filter((item) => item.purpose === "aluguel").length}</strong><small>Opções para locação</small></div></div>
              <div className="table-toolbar"><div><h2>Todos os anúncios</h2><span>{visible.length} imóveis</span></div><label className="table-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome ou bairro" /></label></div>
              <div className="property-table-wrap"><table className="property-table"><thead><tr><th>IMÓVEL</th><th>FINALIDADE</th><th>PREÇO</th><th>STATUS</th><th></th></tr></thead><tbody>{visible.map((item) => <tr key={item.id}><td><div className="table-property"><Image src={item.image} alt="" width={64} height={48} unoptimized /><span><strong>{item.title}</strong><small>{item.neighborhood}, {item.city}</small></span></div></td><td><span className="type-label">{item.purpose === "venda" ? "Venda" : "Aluguel"}</span></td><td><strong>{formatCurrency(item.price, item.purpose)}</strong></td><td><span className={item.status === "publicado" ? "status-label published" : "status-label draft"}><i />{item.status === "publicado" ? "Publicado" : "Rascunho"}</span></td><td><button className="row-action" aria-label={"Ações para " + item.title}>···</button></td></tr>)}</tbody></table></div>
            </>
          ) : null}

          {tab === "aparencia" ? (
            <>
              <div className="admin-page-heading"><div><span className="eyebrow">IDENTIDADE DA MARCA</span><h1>Aparência do site</h1><p>Personalize a vitrine para combinar com a identidade da sua imobiliária.</p></div><button className="button button-dark" onClick={() => setNotice("Configurações preparadas. A gravação permanente será ativada com o Supabase.")}>Salvar alterações</button></div>
              <div className="appearance-layout"><div className="appearance-form">
                <section className="settings-card"><h2>Informações da marca</h2><p>Os dados principais exibidos no site.</p><label className="form-label">Nome da imobiliária<input value={companyName} onChange={(e) => setCompanyName(e.target.value)} /></label><label className="form-label">Título principal<input value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} /></label><label className="form-label">Logotipo<div className="upload-placeholder"><span>⇧</span><strong>Enviar logotipo</strong><small>PNG ou SVG · até 2 MB</small><input type="file" accept="image/png,image/svg+xml" /></div></label></section>
                <section className="settings-card"><h2>Cores da identidade</h2><p>Escolha as cores que representam sua marca.</p><div className="color-row"><label>Cor principal<div className="color-picker"><input type="color" value={themeColor} onChange={(e) => setThemeColor(e.target.value)} /><code>{themeColor.toUpperCase()}</code></div></label><label>Cor de destaque<div className="color-picker"><input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} /><code>{accentColor.toUpperCase()}</code></div></label></div></section>
                <section className="settings-card"><h2>Tipografia</h2><p>Escolha uma combinação para os títulos e textos.</p><label className="form-label">Fonte do site<select defaultValue="Inter"><option>Inter</option><option>DM Sans</option><option>Manrope</option><option>Playfair Display</option></select></label></section>
              </div><div className="appearance-preview"><div className="preview-heading"><span>PRÉVIA DO SITE</span><span className="preview-live"><i /> AO VIVO</span></div><div className="preview-site" style={{ "--preview-primary": themeColor, "--preview-accent": accentColor } as CSSProperties}><div className="preview-nav"><strong>{companyName || "Sua imobiliária"}</strong><span>Comprar　 Alugar　 Sobre</span></div><div className="preview-hero"><small>ENCONTRE SEU LUGAR</small><h3>{heroTitle || "Seu próximo endereço começa aqui."}</h3><button>Buscar imóveis ↗</button></div><div className="preview-cards"><div /><div /><div /></div></div><p className="preview-caption">A prévia é ilustrativa. As configurações finais serão aplicadas à vitrine do domínio da imobiliária.</p></div></div>
            </>
          ) : null}

          {tab === "equipe" ? (
            <>
              <div className="admin-page-heading"><div><span className="eyebrow">ACESSOS</span><h1>Equipe da imobiliária</h1><p>O proprietário e os funcionários terão contas individuais.</p></div><button className="button button-dark" onClick={() => setNotice("O convite por e-mail será ativado quando a autenticação Supabase estiver conectada.")}>＋ Convidar funcionário</button></div>
              <div className="settings-card team-card"><h2>Membros com acesso</h2><p>Esta é uma lista demonstrativa dos perfis previstos no MVP.</p><div className="team-member"><span className="profile-avatar">MC</span><span><strong>Mariana Costa</strong><small>mariana@horizonteimoveis.com.br</small></span><span className="role-pill owner-role">Proprietária</span></div><div className="team-member"><span className="profile-avatar staff-avatar">AF</span><span><strong>André Ferreira</strong><small>andre@horizonteimoveis.com.br</small></span><span className="role-pill">Funcionário</span></div></div>
            </>
          ) : null}
          <div className="admin-notice">{notice}</div>
        </div>
      </section>

      {showForm ? <div className="modal-backdrop" role="presentation" onClick={() => setShowForm(false)}><div className="property-modal" role="dialog" aria-modal="true" aria-labelledby="new-property-title" onClick={(event) => event.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">NOVO ANÚNCIO</span><h2 id="new-property-title">Cadastrar imóvel</h2></div><button onClick={() => setShowForm(false)} className="modal-close" aria-label="Fechar">×</button></div><form onSubmit={addProperty}><label className="form-label">Título do anúncio<input name="title" required placeholder="Ex.: Casa com área gourmet" /></label><div className="form-two"><label className="form-label">Finalidade<select name="purpose"><option value="venda">Venda</option><option value="aluguel">Aluguel</option></select></label><label className="form-label">Tipo<select name="type"><option>Casa</option><option>Apartamento</option><option>Sobrado</option><option>Terreno</option></select></label></div><div className="form-two"><label className="form-label">Preço (R$)<input name="price" type="number" min="0" required placeholder="450000" /></label><label className="form-label">Área (m²)<input name="area" type="number" min="0" placeholder="120" /></label></div><label className="form-label">Endereço completo<input name="address" required placeholder="Rua, número, bairro, cidade, estado e CEP" /></label><div className="form-two"><label className="form-label">Quartos<input name="bedrooms" type="number" min="0" /></label><label className="form-label">Banheiros<input name="bathrooms" type="number" min="0" /></label></div><label className="form-label">Fotografias<div className="upload-placeholder"><span>⇧</span><strong>Selecionar fotos</strong><small>JPG, PNG ou WebP · até 10 MB por imagem</small><input type="file" accept="image/*" multiple /></div></label><div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setShowForm(false)}>Cancelar</button><button type="submit" className="button button-dark">Adicionar à prévia</button></div></form></div></div> : null}
    </main>
  );
}