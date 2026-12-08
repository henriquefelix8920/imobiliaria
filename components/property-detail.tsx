import Image from "next/image";
import Link from "next/link";
import { demoCompany, formatCurrency, getWhatsAppLink, type Property } from "@/lib/demo-data";

export default function PropertyDetail({ property, company = demoCompany, homeHref = "/" }: { property: Property; company?: typeof demoCompany; homeHref?: string }) {
  const mapQuery = encodeURIComponent(property.fullAddress);
  return (
    <main className="detail-page">
      <header className="public-header detail-header">
        <Link className="brand" href={homeHref}><span className="brand-mark">H</span><span><strong>{company.name.split(" ")[0].toLowerCase()}</strong><small>IMÓVEIS</small></span></Link>
        <Link className="button button-outline button-small" href={homeHref}>← Voltar à vitrine</Link>
      </header>
      <div className="detail-container">
        <div className="detail-breadcrumb"><Link href={homeHref}>Início</Link><span>/</span><span>{property.title}</span></div>
        <div className="detail-heading">
          <div><span className="eyebrow">{property.purpose === "venda" ? "IMÓVEL À VENDA" : "IMÓVEL PARA ALUGAR"} · CÓDIGO {property.id}</span><h1>{property.title}</h1><p>⌖ {property.fullAddress}</p></div>
          <div className="detail-price">{formatCurrency(property.price, property.purpose)}</div>
        </div>
        <div className="detail-gallery">
          {property.images.slice(0, 3).map((image, index) => <div className={"detail-photo photo-" + index} key={image}><Image src={image} alt={property.title + " - foto " + (index + 1)} fill sizes="(max-width: 700px) 100vw, 60vw" unoptimized /></div>)}
        </div>
        <div className="detail-columns">
          <section className="detail-main">
            <div className="detail-specs">
              <div><strong>{property.bedrooms || "—"}</strong><span>Quartos</span></div>
              <div><strong>{property.bathrooms || "—"}</strong><span>Banheiros</span></div>
              <div><strong>{property.parking || "—"}</strong><span>Vagas</span></div>
              <div><strong>{property.area} m²</strong><span>Área total</span></div>
            </div>
            <h2>Sobre este imóvel</h2><p className="detail-description">{property.description}</p>
            <h2>Localização</h2><p className="detail-address">{property.fullAddress}</p>
            <div className="map-frame"><iframe title="Mapa da localização do imóvel" src={"https://maps.google.com/maps?q=" + mapQuery + "&output=embed"} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>
            <a className="map-link" href={"https://www.google.com/maps/search/?api=1&query=" + mapQuery} target="_blank" rel="noreferrer">Abrir endereço no Google Maps ↗</a>
          </section>
          <aside className="contact-card">
            <span className="eyebrow">FALE COM A EQUIPE</span><h3>Gostou deste imóvel?</h3><p>Envie uma mensagem e receba mais informações sobre esta oportunidade.</p>
            {company.whatsapp ? <a className="button button-whatsapp" href={getWhatsAppLink(company.whatsapp, property)} target="_blank" rel="noreferrer">Conversar pelo WhatsApp ↗</a> : <p className="contact-card-foot">WhatsApp ainda não configurado pela imobiliária.</p>}
            <div className="contact-card-foot">Atendimento {company.name}<br />{company.email}</div>
          </aside>
        </div>
      </div>
      <footer className="public-footer"><span>© 2026 {company.name}. Conteúdo ilustrativo.</span><Link href={homeHref}>Voltar para a vitrine</Link></footer>
    </main>
  );
}