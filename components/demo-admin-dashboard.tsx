"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { demoCompany, demoProperties, formatCurrency, type Property, type Purpose } from "@/lib/demo-data";

type Tab = "imoveis" | "aparencia" | "equipe";

const initialDraft = {
  title: "",
  purpose: "venda" as Purpose,
  type: "Casa",
  price: "",
  area: "",
  neighborhood: "",
  city: "Frutal",
  bedrooms: "3"
};

export default function DemoAdminDashboard() {
  const [tab, setTab] = useState<Tab>("imoveis");
  const [items, setItems] = useState<Property[]>(demoProperties);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Property | null>(null);
  const [draft, setDraft] = useState(initialDraft);
  const [notice, setNotice] = useState("");
  const [companyName, setCompanyName] = useState(demoCompany.name);
  const [heroTitle, setHeroTitle] = useState(demoCompany.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(demoCompany.heroSubtitle);
  const [primary, setPrimary] = useState(demoCompany.primaryColor);
  const [accent, setAccent] = useState(demoCompany.accentColor);
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);

  const filtered = useMemo(
    () => items.filter((item) => (item.title + " " + item.neighborhood + " " + item.city).toLowerCase().includes(search.toLowerCase())),
    [items, search]
  );

  function openNew() {
    setSelectedPhotos([]);
    setEditing(null);
    setDraft(initialDraft);
    setShowForm(true);
  }

  function openEdit(item: Property) {
    setSelectedPhotos([]);
    setEditing(item);
    setDraft({
      title: item.title,
      purpose: item.purpose,
      type: item.type,
      price: String(item.price),
      area: String(item.area),
      neighborhood: item.neighborhood,
      city: item.city,
      bedrooms: String(item.bedrooms)
    });
    setShowForm(true);
  }

  function handlePhotoSelection(event: React.ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(event.target.files ?? []);
    const allowed = incoming.filter((file) => file.type.startsWith("image/") && file.size <= 10 * 1024 * 1024).slice(0, 8);
    const rejected = incoming.length - allowed.length;
    setSelectedPhotos(allowed.map((file) => URL.createObjectURL(file)));
    if (rejected > 0) {
      setNotice("Algumas fotos foram ignoradas. Escolha até 8 imagens, com no máximo 10 MB cada.");
    } else if (allowed.length > 0) {
      setNotice(allowed.length + " foto(s) selecionada(s). Confira as miniaturas antes de salvar.");
    }
  }

  function saveDemoProperty(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = draft.title.trim();
    if (!title) return;
    if (editing) {
      setItems((current) => current.map((item) => item.id === editing.id ? {
        ...item,
        title,
        purpose: draft.purpose,
        type: draft.type,
        price: Number(draft.price) || 0,
        area: Number(draft.area) || 0,
        neighborhood: draft.neighborhood,
        city: draft.city,
        bedrooms: Number(draft.bedrooms) || 0,
        image: selectedPhotos[0] ?? item.image,
        images: [...(item.images?.length ? item.images : [item.image]), ...selectedPhotos]
      } : item));
      setNotice("Alterações simuladas nesta demonstração. Nada foi enviado a um banco de dados.");
    } else {
      const id = "demo-" + String(items.length + 1).padStart(3, "0");
      const slug = title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const image = selectedPhotos[0] ?? demoProperties[0].image;
      const images = selectedPhotos.length > 0 ? selectedPhotos : [image];
      const next: Property = {
        id, slug, title,
        purpose: draft.purpose,
        price: Number(draft.price) || 0,
        type: draft.type,
        bedrooms: Number(draft.bedrooms) || 0,
        bathrooms: 2,
        parking: 2,
        area: Number(draft.area) || 0,
        fullAddress: [draft.neighborhood, draft.city, "MG"].filter(Boolean).join(", "),
        neighborhood: draft.neighborhood,
        city: draft.city,
        state: "MG",
        description: "Anúncio ilustrativo criado durante a demonstração do painel.",
        image,
        images,
        status: "publicado"
      };
      setItems((current) => [next, ...current]);
      setNotice("Imóvel de exemplo adicionado. Essa alteração existe apenas enquanto a demonstração estiver aberta.");
    }
    setShowForm(false);
    setEditing(null);
    setDraft(initialDraft);
    setSelectedPhotos([]);
  }

  function toggleStatus(item: Property) {
    setItems((current) => current.map((property) => property.id === item.id
      ? { ...property, status: property.status === "publicado" ? "rascunho" : "publicado" }
      : property));
    setNotice("Status alterado apenas na demonstração. Os dados reais permanecem intactos.");
  }

  function deleteDemoProperty(item: Property) {
    setItems((current) => current.filter((property) => property.id !== item.id));
    setNotice("Imóvel removido apenas desta demonstração.");
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/demonstracao" className="admin-brand">
          <span className="brand-mark">H</span>
          <span><strong>{companyName}</strong><small>PAINEL DEMONSTRATIVO</small></span>
        </Link>
        <div className="workspace-label">ESPAÇO DE TRABALHO</div>
        <div className="workspace-card">
          <span className="workspace-avatar">H</span>
          <span><strong>{companyName}</strong><small>Conta de demonstração</small></span>
          <span>⌄</span>
        </div>
        <nav className="admin-nav">
          <span className="admin-nav-label">GERENCIAR</span>
          <button className={tab === "imoveis" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setTab("imoveis")}><span>▦</span> Imóveis <small>{items.length}</small></button>
          <button className={tab === "aparencia" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setTab("aparencia")}><span>◐</span> Aparência</button>
          <button className={tab === "equipe" ? "admin-nav-item selected" : "admin-nav-item"} onClick={() => setTab("equipe")}><span>♙</span> Equipe</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><strong>Ambiente de demonstração</strong><p>Explore as telas e os recursos do painel com dados fictícios.</p><Link href="/demonstracao">Voltar à vitrine ↗</Link></div>
          <Link href="/demonstracao" className="back-to-site">↗ <span>Visualizar site público</span></Link>
          <div className="profile-row"><span className="profile-avatar">ML</span><span><strong>Marina Lopes</strong><small>Proprietária · exemplo</small></span><span className="role-pill owner-role">DEMO</span></div>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div className="mobile-admin-brand">{companyName.toUpperCase()} <span>· PAINEL DEMO</span></div>
          <div className="breadcrumbs">{companyName} <span>/</span> {tab === "imoveis" ? "Imóveis" : tab === "aparencia" ? "Aparência" : "Equipe"}</div>
          <div className="admin-top-actions"><span className="live-chip">MODO DEMONSTRAÇÃO</span><span className="profile-avatar small-avatar">ML</span></div>
        </header>

        <div className="admin-content">
          <div className="form-success global-success" role="status">
            <span><strong>Ambiente demonstrativo.</strong> Os dados são fictícios; nenhuma alteração será salva na conta de um cliente.</span>
          </div>
          {notice ? <div className="form-success global-success">{notice}<button onClick={() => setNotice("")}>×</button></div> : null}

          {tab === "imoveis" ? <>
            <div className="admin-page-heading">
              <div><span className="eyebrow">CATÁLOGO</span><h1>Seus imóveis</h1><p>Cadastre e atualize os anúncios que aparecem na sua vitrine.</p></div>
              <button className="button button-dark" onClick={openNew}>＋ Novo imóvel</button>
            </div>
            <div className="stats-grid">
              <div className="stat-card"><span>Total de imóveis</span><strong>{items.length}</strong><small>Em seu catálogo</small></div>
              <div className="stat-card"><span>Publicados</span><strong>{items.filter((x) => x.status === "publicado").length}</strong><small>Visíveis na vitrine</small></div>
              <div className="stat-card"><span>Venda</span><strong>{items.filter((x) => x.purpose === "venda").length}</strong><small>À venda</small></div>
              <div className="stat-card"><span>Aluguel</span><strong>{items.filter((x) => x.purpose === "aluguel").length}</strong><small>Para alugar</small></div>
            </div>
            <div className="table-toolbar"><div><h2>Todos os anúncios</h2><span>{filtered.length} imóveis</span></div><label className="table-search"><span>⌕</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome ou bairro" /></label></div>
            <div className="property-table-wrap">
              <table className="property-table">
                <thead><tr><th>IMÓVEL</th><th>FINALIDADE</th><th>PREÇO</th><th>STATUS</th><th>AÇÕES</th></tr></thead>
                <tbody>{filtered.map((item) => <tr key={item.id}>
                  <td><div className="table-property"><Image src={item.image} alt="" width={64} height={48} unoptimized /><span><strong>{item.title}</strong><small>{item.neighborhood}, {item.city}</small></span></div></td>
                  <td><span className="type-label">{item.purpose === "venda" ? "Venda" : "Aluguel"}</span></td>
                  <td><strong>{formatCurrency(item.price, item.purpose)}</strong></td>
                  <td><span className={item.status === "publicado" ? "status-label published" : "status-label draft"}><i />{item.status === "publicado" ? "Publicado" : "Rascunho"}</span></td>
                  <td><div className="row-actions"><button className="row-action" onClick={() => openEdit(item)}>Editar</button><button className="row-action" onClick={() => toggleStatus(item)}>{item.status === "publicado" ? "Despublicar" : "Publicar"}</button><button className="row-action danger-action" onClick={() => deleteDemoProperty(item)}>Excluir</button></div></td>
                </tr>)}</tbody>
              </table>
              {filtered.length === 0 ? <div className="table-empty">Nenhum imóvel encontrado.</div> : null}
            </div>
          </> : null}

          {tab === "aparencia" ? <>
            <div className="admin-page-heading"><div><span className="eyebrow">IDENTIDADE DA MARCA</span><h1>Aparência do site</h1><p>Personalize a vitrine da sua imobiliária.</p></div></div>
            <form className="appearance-layout" onSubmit={(event) => { event.preventDefault(); setNotice("Personalização simulada. Nada foi salvo fora deste navegador."); }}>
              <div className="appearance-form">
                <section className="settings-card"><h2>Informações da marca</h2><p>Textos exibidos na página inicial.</p>
                  <label className="form-label">Nome da imobiliária<input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required /></label>
                  <label className="form-label">Título principal<input value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} required /></label>
                  <label className="form-label">Subtítulo<input value={heroSubtitle} onChange={(e) => setHeroSubtitle(e.target.value)} /></label>
                </section>
                <section className="settings-card"><h2>Cores da identidade</h2><p>Escolha as cores da sua marca.</p>
                  <div className="color-row">
                    <label>Cor principal<div className="color-picker"><input type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} /><code>{primary.toUpperCase()}</code></div></label>
                    <label>Cor de destaque<div className="color-picker"><input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} /><code>{accent.toUpperCase()}</code></div></label>
                  </div>
                </section>
                <button className="button button-dark">Salvar personalização →</button>
              </div>
              <div className="appearance-preview"><div className="preview-heading"><span>PRÉVIA DO SITE</span><span className="preview-live"><i /> PRÉVIA</span></div>
                <div className="preview-site" style={{ "--preview-primary": primary, "--preview-accent": accent } as React.CSSProperties}>
                  <div className="preview-nav"><strong>{companyName}</strong><span>Comprar　 Alugar　 Sobre</span></div>
                  <div className="preview-hero"><small>ENCONTRE SEU LUGAR</small><h3>{heroTitle}</h3><button>Buscar imóveis ↗</button></div>
                  <div className="preview-cards"><div /><div /><div /></div>
                </div><p className="preview-caption">Prévia ilustrativa da personalização. As alterações não são persistidas.</p>
              </div>
            </form>
          </> : null}

          {tab === "equipe" ? <div className="settings-card team-card">
            <span className="eyebrow">ACESSOS</span><h2>Equipe da imobiliária</h2><p>Exemplo de como os usuários da imobiliária aparecem no painel.</p>
            <div className="team-member"><span className="profile-avatar">ML</span><span><strong>Marina Lopes</strong><small>marina@horizonteimoveis.com.br · Conta de exemplo</small></span><span className="role-pill owner-role">Proprietária</span></div>
            <div className="team-member"><span className="profile-avatar">RC</span><span><strong>Rafael Costa</strong><small>rafael@horizonteimoveis.com.br · Conta de exemplo</small></span><span className="role-pill">Funcionário</span></div>
          </div> : null}
        </div>
      </section>

      {showForm ? <div className="modal-backdrop" role="presentation" onClick={() => setShowForm(false)}>
        <div className="property-modal" role="dialog" aria-modal="true" aria-labelledby="demo-property-title" onClick={(event) => event.stopPropagation()}>
          <div className="modal-heading"><div><span className="eyebrow">ANÚNCIO DE EXEMPLO</span><h2 id="demo-property-title">{editing ? "Editar imóvel" : "Cadastrar imóvel"}</h2></div><button type="button" onClick={() => setShowForm(false)} className="modal-close" aria-label="Fechar">×</button></div>
          <form onSubmit={saveDemoProperty}>
            <label className="form-label">Título do anúncio<input required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Ex.: Casa com área gourmet" /></label>
            <div className="form-two"><label className="form-label">Finalidade<select value={draft.purpose} onChange={(e) => setDraft({ ...draft, purpose: e.target.value as Purpose })}><option value="venda">Venda</option><option value="aluguel">Aluguel</option></select></label><label className="form-label">Tipo<select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })}><option>Casa</option><option>Apartamento</option><option>Sobrado</option><option>Terreno</option></select></label></div>
            <div className="form-two"><label className="form-label">Preço (R$)<input type="number" min="0" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} required /></label><label className="form-label">Área (m²)<input type="number" min="0" value={draft.area} onChange={(e) => setDraft({ ...draft, area: e.target.value })} /></label></div>
            <div className="form-two"><label className="form-label">Bairro<input value={draft.neighborhood} onChange={(e) => setDraft({ ...draft, neighborhood: e.target.value })} /></label><label className="form-label">Cidade<input value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} required /></label></div>
            <label className="form-label">Quartos<input type="number" min="0" value={draft.bedrooms} onChange={(e) => setDraft({ ...draft, bedrooms: e.target.value })} /></label>
            <label className="form-label">Fotos do imóvel
              <div className="upload-placeholder">
                <span>⇧</span>
                <strong>Selecionar fotos do computador</strong>
                <small>JPG, PNG, WebP ou AVIF · até 8 fotos · 10 MB por foto</small>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={handlePhotoSelection} />
              </div>
            </label>
            {editing?.images?.length ? <div>
              <strong className="form-label">Fotos já cadastradas</strong>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))", gap: "10px", marginTop: "8px" }}>
                {editing.images.map((photo, index) => <div key={photo + index}>
                  <Image src={photo} alt={"Foto atual " + (index + 1)} width={140} height={100} unoptimized style={{ width: "100%", height: "76px", objectFit: "cover", borderRadius: "8px" }} />
                  <small>Foto {index + 1}</small>
                </div>)}
              </div>
            </div> : null}
            {selectedPhotos.length > 0 ? <div>
              <strong className="form-label">Prévia das fotos selecionadas ({selectedPhotos.length})</strong>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))", gap: "10px", marginTop: "8px" }}>
                {selectedPhotos.map((photo, index) => <div key={photo}>
                  <Image src={photo} alt={"Nova foto " + (index + 1)} width={140} height={100} unoptimized style={{ width: "100%", height: "76px", objectFit: "cover", borderRadius: "8px" }} />
                  <small>Nova foto {index + 1}</small>
                </div>)}
              </div>
            </div> : null}
            <div className="form-success">As fotos selecionadas serão exibidas no painel durante esta demonstração. Nenhum arquivo será enviado ao servidor ou armazenado em uma conta real.</div>
            <div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setShowForm(false)}>Cancelar</button><button type="submit" className="button button-dark">Salvar exemplo</button></div>
          </form>
        </div>
      </div> : null}
    </main>
  );
}
