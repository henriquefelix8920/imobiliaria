"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { demoCompany, demoProperties, formatCurrency, type Purpose } from "@/lib/demo-data";

export default function PublicShowcase() {
  const [company, setCompany] = useState(demoCompany);
  const [catalogLabel, setCatalogLabel] = useState("Catálogo de demonstração");
  const [purpose, setPurpose] = useState<"todos" | Purpose>("todos");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("Todos os tipos");
  const [allProperties, setAllProperties] = useState(demoProperties);

  useEffect(() => {
    let cancelled = false;

    async function loadPublicInventory() {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) return;

      try {
        const host = window.location.hostname.toLowerCase();
        const { data: domain, error: domainError } = await supabase
          .from("tenant_domains")
          .select("tenant_id")
          .eq("domain", host)
          .not("verified_at", "is", null)
          .maybeSingle();

        if (domainError) throw domainError;

        const tenantId = domain?.tenant_id as string | undefined;
        if (!tenantId) {
          if (!cancelled) {
            setAllProperties([]);
            setCatalogLabel("Domínio ainda não vinculado");
          }
          return;
        }

        const [{ data: tenant }, { data: settings }, { data: rows, error: propertiesError }] = await Promise.all([
          supabase.from("tenants").select("name").eq("id", tenantId).single(),
          supabase.from("tenant_settings").select("*").eq("tenant_id", tenantId).maybeSingle(),
          supabase.from("properties").select("*").eq("tenant_id", tenantId).eq("status", "published").order("published_at", { ascending: false })
        ]);

        if (propertiesError) throw propertiesError;
        if (cancelled) return;

        const { data: photos, error: photosError } = rows.length
          ? await supabase.from("property_images").select("property_id,storage_path,sort_order").eq("tenant_id", tenantId).order("sort_order")
          : { data: [], error: null };

        if (photosError) throw photosError;

        const photoMap = new Map<string, string[]>();
        (photos ?? []).forEach((photo: { property_id: string; storage_path: string }) => {
          const url = supabase.storage.from("property-images").getPublicUrl(photo.storage_path).data.publicUrl;
          photoMap.set(photo.property_id, [...(photoMap.get(photo.property_id) ?? []), url]);
        });

        const mapped = rows.map((row: any) => {
          const images = photoMap.get(row.id) ?? [];
          return {
            id: row.id,
            slug: row.slug,
            title: row.title,
            purpose: row.purpose,
            price: Number(row.price),
            type: row.property_type,
            bedrooms: row.bedrooms,
            bathrooms: row.bathrooms,
            parking: row.parking_spaces,
            area: Number(row.area_sqm),
            fullAddress: row.full_address,
            neighborhood: row.neighborhood ?? "",
            city: row.city,
            state: row.state,
            description: row.description,
            image: images[0] ?? demoProperties[0].image,
            images,
            featured: row.featured,
            status: "publicado" as const
          };
        });

        if (cancelled) return;
        setAllProperties(mapped);
        setCompany({
          ...demoCompany,
          name: tenant?.name ?? demoCompany.name,
          tagline: settings?.hero_subtitle ?? demoCompany.tagline,
          whatsapp: settings?.whatsapp ?? "",
          email: settings?.public_email ?? "",
          address: settings?.public_address ?? "",
          primaryColor: settings?.primary_color ?? demoCompany.primaryColor,
          accentColor: settings?.accent_color ?? demoCompany.accentColor,
          heroTitle: settings?.hero_title ?? company.heroTitle,
          heroSubtitle: settings?.hero_subtitle ?? company.heroSubtitle
        });
        setCatalogLabel("Catálogo atualizado");
      } catch {
        if (!cancelled) {
          setAllProperties([]);
          setCatalogLabel("Não foi possível carregar o catálogo");
        }
      }
    }

    void loadPublicInventory();
    return () => { cancelled = true; };
  }, []);

  const properties = useMemo(() => allProperties.filter((property) => {
    const matchesPurpose = purpose === "todos" || property.purpose === purpose;
    const haystack = (property.title + " " + property.neighborhood + " " + property.city + " " + property.type).toLowerCase();
    const matchesQuery = haystack.includes(query.toLowerCase().trim());
    const matchesKind = kind === "Todos os tipos" || property.type.toLowerCase() === kind.toLowerCase();
    return matchesPurpose && matchesQuery && matchesKind && property.status === "publicado";
  }), [allProperties, purpose, query, kind]);

  return (
    <main className="public-site" style={{ "--green": company.primaryColor, "--gold": company.accentColor } as React.CSSProperties}>
      <div className="announcement"><span>✦</span> Encontre um lugar para viver novas histórias</div>
      <header className="public-header">
        <Link className="brand" href="/" aria-label={company.name + " - início"}>
          <span className="brand-mark">H</span>
          <span><strong>{company.name.split(" ")[0].toLowerCase()}</strong><small>IMÓVEIS</small></span>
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
        {company.whatsapp ? <a className="button button-light" href={"https://wa.me/" + company.whatsapp.replace(/\D/g, "")} target="_blank" rel="noreferrer">Fale com a equipe <span>↗</span></a> : company.email ? <a className="button button-light" href={"mailto:" + company.email}>Fale com a equipe <span>↗</span></a> : null}
      </section>

      <footer className="public-footer">
        <Link className="brand brand-footer" href="/"><span className="brand-mark">H</span><span><strong>{company.name.split(" ")[0].toLowerCase()}</strong><small>IMÓVEIS</small></span></Link>
        <span>© 2026 {company.name}.</span>
        <span>{company.address}</span>
      </footer>
    </main>
  );
}
