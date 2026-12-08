"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { demoCompany, demoProperties, formatCurrency, type Purpose } from "@/lib/demo-data";

export default function PublicShowcase({ demoMode = false }: { demoMode?: boolean }) {
  const [company, setCompany] = useState(demoCompany);
  const [catalogLabel, setCatalogLabel] = useState("Catálogo de demonstração");
  const [purpose, setPurpose] = useState<"todos" | Purpose>("todos");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("Todos os tipos");
  const [allProperties, setAllProperties] = useState(demoProperties);

  useEffect(() => {
    if (demoMode) return;
    let cancelled = false;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    async function loadPublicInventory() {
      try {
        const response = await fetch("/api/public/catalog", { cache: "no-store" });
        if (response.status === 404) {
          // Vercel preview URLs are used as the public demo and are not tenant domains.
          // Keep the sample catalogue visible there instead of clearing the list after hydration.
          const hostname = window.location.hostname.toLowerCase();
          const isDemoHost =
            hostname === "localhost" ||
            hostname === "127.0.0.1" ||
            hostname.endsWith(".vercel.app");

          if (!cancelled) {
            setAllProperties(isDemoHost ? demoProperties : []);
            setCatalogLabel(isDemoHost ? "Catálogo de demonstração" : "Domínio ainda não vinculado");
          }
          return;
        }
        if (!response.ok) throw new Error("Falha ao carregar vitrine.");

        const result = await response.json() as {
          company?: Partial<typeof demoCompany>;
          properties?: typeof demoProperties;
        };
        if (cancelled) return;
        setCompany({ ...demoCompany, ...(result.company ?? {}) });
        setAllProperties(result.properties ?? []);
        setCatalogLabel("Catálogo atualizado");
      } catch {
        // Keep demo data on local/preview hosts during temporary API failures.
        // A real custom domain must never fall back to another tenant's sample catalogue.
        const hostname = window.location.hostname.toLowerCase();
        const isDemoHost =
          hostname === "localhost" ||
          hostname === "127.0.0.1" ||
          hostname.endsWith(".vercel.app");

        if (!cancelled) {
          setAllProperties(isDemoHost ? demoProperties : []);
          setCatalogLabel(
            isDemoHost ? "Catálogo de demonstração" : "Não foi possível carregar o catálogo"
          );
        }
      }
    }

    void loadPublicInventory();
    return () => { cancelled = true; };
  }, [demoMode]);

  const basePath = demoMode ? "/demonstracao" : "";
  const properties = useMemo(() => allProperties.filter((property) => {
    const matchesPurpose = purpose === "todos" || property.purpose === purpose;
    const haystack = (property.title + " " + property.neighborhood + " " + property.city + " " + property.type).toLowerCase();
    const matchesQuery = haystack.includes(query.toLowerCase().trim());
    const matchesKind = kind === "Todos os tipos" || property.type.toLowerCase() === kind.toLowerCase();
    return matchesPurpose && matchesQuery && matchesKind && property.status === "publicado";
  }), [allProperties, purpose, query, kind]);

  return (
    <main className="public-site" style={{ "--green": company.primaryColor, "--gold": company.accentColor } as React.CSSProperties}>
      <div className="announcement"><span>✦</span> {demoMode ? "AMBIENTE DE DEMONSTRAÇÃO · Dados e imóveis ilustrativos" : "Encontre um lugar para viver novas histórias"}</div>
      <header className="public-header">
        <Link className="brand" href={basePath || "/"} aria-label={company.name + " - início"}>
          <span className="brand-mark">H</span>
          <span><strong>{company.name.split(" ")[0].toLowerCase()}</strong><small>IMÓVEIS</small></span>
        </Link>
        <nav className="main-nav" aria-label="Navegação principal">
          <a href="#imoveis">Comprar</a>
          <a href="#imoveis" onClick={() => setPurpose("aluguel")}>Alugar</a>
          <a href="#sobre">Sobre nós</a>
        </nav>
        <Link className="button button-outline button-small" href={demoMode ? "/demonstracao/painel" : "/painel"}>Acessar painel <span>↗</span></Link>
      </header>

      <section className="hero">
        <div className="hero-image" />
        <div className="hero-shade" />
        <div className="hero-content">
          <span className="eyebrow eyebrow-light">{company.name.toUpperCase()}</span>
          <h1>{company.heroTitle}</h1>
          <p>{company.heroSubtitle}</p>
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
          <div><span className="eyebrow">NOSSA VITRINE</span><h2>Encontre seu próximo endereço.</h2><p>Explore imóveis para comprar ou alugar na sua cidade e região.</p></div>
          <div className="listing-count"><strong>{properties.length.toString().padStart(2, "0")}</strong><span>imóveis disponíveis</span></div>
        </div>
        <div className="filter-row">
          <div className="filter-pills">
            <button className={purpose === "todos" ? "filter-pill active" : "filter-pill"} onClick={() => setPurpose("todos")}>Todos</button>
            <button className={purpose === "venda" ? "filter-pill active" : "filter-pill"} onClick={() => setPurpose("venda")}>Comprar</button>
            <button className={purpose === "aluguel" ? "filter-pill active" : "filter-pill"} onClick={() => setPurpose("aluguel")}>Alugar</button>
          </div>
          <span className="results-note">{catalogLabel} · {properties.length} resultados</span>
        </div>
        {properties.length > 0 ? (
          <div className="property-grid">
            {properties.map((property) => (
              <article className="property-card" key={property.id}>
                <Link href={(basePath ? basePath + "/imovel/" : "/imovel/") + property.slug} className="property-image-wrap">
                  <Image src={property.image} alt={property.title} fill sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" unoptimized className="property-image" />
                  <span className="property-badge">{property.purpose === "venda" ? "À VENDA" : "PARA ALUGAR"}</span>
                  {property.featured ? <span className="featured-badge">DESTAQUE</span> : null}
                  <span className="image-arrow">↗</span>
                </Link>
                <div className="property-info">
                  <div className="property-price">{formatCurrency(property.price, property.purpose)}</div>
                  <Link href={(basePath ? basePath + "/imovel/" : "/imovel/") + property.slug} className="property-title">{property.title}</Link>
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
        {company.whatsapp ? <a className="button button-light" href={"https://wa.me/" + company.whatsapp.replace(/\D/g, "")} target="_blank" rel="noreferrer">Fale com a equipe <span>↗</span></a> : company.email ? <a className="button button-light" href={"mailto:" + company.email}>Fale com a equipe <span>↗</span></a> : null}
      </section>

      <footer className="public-footer">
        <Link className="brand brand-footer" href={basePath || "/"}><span className="brand-mark">H</span><span><strong>{company.name.split(" ")[0].toLowerCase()}</strong><small>IMÓVEIS</small></span></Link>
        <span>© 2026 {company.name}.</span>
        <span>{company.address}</span>
      </footer>
    </main>
  );
}
