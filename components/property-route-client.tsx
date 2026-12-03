"use client";

import { useEffect, useState } from "react";
import { demoCompany, demoProperties, type Property } from "@/lib/demo-data";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import PropertyDetail from "@/components/property-detail";

export default function PropertyRouteClient({ slug }: { slug: string }) {
  const [property, setProperty] = useState<Property | null>(null);
  const [company, setCompany] = useState(demoCompany);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const supabase = createSupabaseBrowserClient();
        if (!supabase) throw new Error("Supabase ainda não configurado.");
        const host = window.location.host.toLowerCase();
        const { data: domain } = await supabase.from("tenant_domains").select("tenant_id").eq("domain", host).not("verified_at", "is", null).maybeSingle();
        let tenantId = domain?.tenant_id as string | undefined;
        if (!tenantId) {
          const { data: tenants } = await supabase.from("tenants").select("id").eq("status", "active").order("created_at").limit(1);
          tenantId = tenants?.[0]?.id;
        }
        if (tenantId) {
          const [{ data: row }, { data: tenant }, { data: settings }] = await Promise.all([
            supabase.from("properties").select("*").eq("tenant_id", tenantId).eq("slug", slug).eq("status", "published").maybeSingle(),
            supabase.from("tenants").select("name").eq("id", tenantId).single(),
            supabase.from("tenant_settings").select("*").eq("tenant_id", tenantId).maybeSingle()
          ]);
          if (row && !cancelled) {
            const { data: photos } = await supabase.from("property_images").select("storage_path,sort_order").eq("property_id", row.id).order("sort_order");
            const images = (photos ?? []).map((photo) => supabase.storage.from("property-images").getPublicUrl(photo.storage_path).data.publicUrl);
            setProperty({
              id: row.id, slug: row.slug, title: row.title, purpose: row.purpose,
              price: Number(row.price), type: row.property_type, bedrooms: row.bedrooms,
              bathrooms: row.bathrooms, parking: row.parking_spaces, area: Number(row.area_sqm),
              fullAddress: row.full_address, neighborhood: row.neighborhood ?? "", city: row.city,
              state: row.state, description: row.description, image: images[0] ?? demoProperties[0].image,
              images: images.length ? images : [demoProperties[0].image], featured: row.featured, status: "publicado"
            });
            setCompany({
              ...demoCompany, name: tenant?.name ?? demoCompany.name,
              whatsapp: settings?.whatsapp ?? "",
              email: settings?.public_email ?? "",
              address: settings?.public_address ?? "",
              primaryColor: settings?.primary_color ?? demoCompany.primaryColor,
              accentColor: settings?.accent_color ?? demoCompany.accentColor,
              heroTitle: settings?.hero_title ?? demoCompany.heroTitle,
              heroSubtitle: settings?.hero_subtitle ?? demoCompany.heroSubtitle
            });
            setLoading(false);
            return;
          }
        }
      } catch {
        // Fallback para o catálogo de demonstração.
      }
      if (!cancelled) {
        setProperty(demoProperties.find((item) => item.slug === slug) ?? null);
        setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [slug]);

  if (loading) return <main className="auth-loading"><span className="loading-mark">H</span><p>Carregando imóvel...</p></main>;
  if (!property) return <main className="not-found"><span className="eyebrow">IMÓVEL NÃO ENCONTRADO</span><h1>Este anúncio não está disponível.</h1><a className="button button-dark" href="/">Voltar à vitrine</a></main>;
  return <PropertyDetail property={property} company={company} />;
}