"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { demoCompany, demoProperties, formatCurrency, type Purpose } from "@/lib/demo-data";

export default function PublicShowcase() {
  const [purpose, setPurpose] = useState<"todos" | Purpose>("todos");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("Todos os tipos");
  const properties = useMemo(() => demoProperties.filter((property) => {
    const matchesPurpose = purpose === "todos" || property.purpose === purpose;
    const haystack = (property.title + " " + property.neighborhood + " " + property.city + " " + property.type).toLowerCase();
    const matchesQuery = haystack.includes(query.toLowerCase().trim());
    const matchesKind = kind === "Todos os tipos" || property.type === kind;
    return matchesPurpose && matchesQuery && matchesKind && property.status === "publicado";
  }), [purpose, query, kind]);

  return (
    <main className="public-site">
      <div className="announcement"><span>✦</span> Encontre um lugar para viver novas histórias</div>
      <header className="public-header">
        <Link className="brand" href="/" aria-label="Horizonte Imóveis - início">
          <span className="brand-mark">H</span>
          <span><strong>horizonte</strong><small>IMÓVEIS</small></span>
        </Link>
        <nav className="main-nav" aria-label="Navegação principal">
          <a href="#imoveis">Comprar</a>
          <a href="#imoveis" onClick={() => setPurpose("aluguel")}>Alugar</a>
          <a href="#sobre">Sobre nós</a>
        </nav>
        <Link className="button button-outline button-small" href="/painel">Acessar painel <span>↗</span></Link>
      </header>

      <section className="hero">
        <div className="hero-image" />
        <div className="hero-shade" />
        <div className="hero-content">
          <span className="eyebrow eyebrow-light">HORIZONTE IMÓVEIS · FRUTAL, MG</span>
          <h1>{demoCompany.heroTitle}</h1>
          <p>{demoCompany.heroSubtitle}</p>
          <div className="hero-search">
            <label className="search-field">
              <span>O que você procura?</span>
              <select value={purpose} onChange={(event) => setPurpose(event.target.value as "todos" | Purpose)}>
                <option value="todos">Comprar ou alugar</option>
                <option value="venda">Comprar</option>
                <option value="aluguel">Alugar</option>
              </select>
            </label>
            <label className="search-field">
              <span>Tipo de imóvel</span>
              <select value={kind} onChange={(event) => setKind(event.target.value)}>
                <option>Todos os tipos</option>
                <option>Casa</option>
                <option>Apartamento</option>
                <option>Sobrado</option>
                <option>Terreno</option>
              </select>
            </label>
            <label className="search-field search-location">
              <span>Localização</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Bairro, cidade ou imóvel" />
            </label>
            <a className="button button-accent search-button" href="#imoveis">Buscar imóveis <span>⌕</span></a>
          </div>
          <div className="hero-note"><span className="status-dot" /> Atendimento próximo, do primeiro contato à mudança.</div>
        </div>
        <div className="hero-caption">Um novo jeito de encontrar seu lugar.</div>
      </section>

      <section className="trust-strip" id="sobre">
        <div><strong>Imóveis selecionados</strong><span>Opções escolhidas com cuidado</span></div>
        <div><strong>Atendimento humano</strong><span>Gente de verdade ao seu lado</span></div>
        <div><strong>Do seu jeito</strong><span>Compra, venda e locação</span></div>
      </section>

      <section className="listing-section" id="imoveis">
        <div className="section-heading">
          <div><span className="eyebrow">NOSSA VITRINE</span><h2>Encontre seu próximo endereço.</h2><p>Explore imóveis para comprar ou alugar em Frutal e região.</p></div>
          <div className="listing-count"><strong>{properties.length.toString().padStart(2, "0")}</strong><span>imóveis disponíveis</span></div>
        </div>
        <div className="filter-row">
          <div className="filter-pills">
            <button className={purpose === "todos" ? "filter-pill active" : "filter-pill"} onClick={() => setPurpose("todos")}>Todos</button>
            <button className={purpose === "venda" ? "filter-pill active" : "filter-pill"} onClick={() => setPurpose("venda")}>Comprar</button>
            <button className={purpose === "aluguel" ? "filter-pill active" : "filter-pill"} onClick={() => setPurpose("aluguel")}>Alugar</button>
          </div>
          <span className="results-note">Mostrando {properties.length} resultados</span>
        </div>
        {properties.length > 0 ? (
          <div className="property-grid">
            {properties.map((property) => (
              <article className="property-card" key={property.id}>
                <Link href={"/imovel/" + property.slug} className="property-image-wrap">
                  <Image src={property.image} alt={property.title} fill sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" unoptimized className="property-image" />
                  <span className="property-badge">{property.purpose === "venda" ? "À VENDA" : "PARA ALUGAR"}</span>
                  {property.featured ? <span className="featured-badge">DESTAQUE</span> : null}
                  <span className="image-arrow">↗</span>
                </Link>
                <div className="property-info">
                  <div className="property-price">{formatCurrency(property.price, property.purpose)}</div>
                  <Link href={"/imovel/" + property.slug} className="property-title">{property.title}</Link>
                  <div className="property-location">⌖ {property.neighborhood}, {property.city} · {property.state}</div>
                  <div className="property-specs">
                    {property.bedrooms > 0 ? <span>♧ {property.bedrooms} quartos</span> : null}
                    {property.bathrooms > 0 ? <span>◉ {property.bathrooms} banheiros</span> : null}
                    <span>↔ {property.area} m²</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state"><span>⌕</span><strong>Nenhum imóvel encontrado</strong><p>Tente ajustar os filtros ou buscar por outro bairro.</p><button className="button button-outline" onClick={() => { setPurpose("todos"); setQuery(""); setKind("Todos os tipos"); }}>Limpar filtros</button></div>
        )}
      </section>

      <section className="contact-banner">
        <div><span className="eyebrow eyebrow-light">VAMOS CONVERSAR?</span><h2>Seu novo endereço pode estar mais perto do que você imagina.</h2><p>Conte o que você procura. Nossa equipe ajuda a encontrar.</p></div>
        <a className="button button-light" href={"mailto:" + demoCompany.email}>Fale com a equipe <span>↗</span></a>
      </section>

      <footer className="public-footer">
        <Link className="brand brand-footer" href="/"><span className="brand-mark">H</span><span><strong>horizonte</strong><small>IMÓVEIS</small></span></Link>
        <span>© 2026 Horizonte Imóveis. Conteúdo ilustrativo para demonstração.</span>
        <span>{demoCompany.address}</span>
      </footer>
    </main>
  );
}