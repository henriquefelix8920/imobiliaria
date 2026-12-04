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
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        if (!cancelled) {
          setProperty(demoProperties.find((item) => item.slug === slug) ?? null);
          setLoading(false);
        }
        return;
      }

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
          if (!cancelled) { setProperty(null); setLoading(false); }
          return;
        }

        const [{ data: row, error: propertyError }, { data: tenant }, { data: settings }] = await Promise.all([
          supabase.from("properties").select("*").eq("tenant_id", tenantId).eq("slug", slug).eq("status", "published").maybeSingle(),
          supabase.from("tenants").select("name").eq("id", tenantId).single(),
          supabase.from("tenant_settings").select("*").eq("tenant_id", tenantId).maybeSingle()
        ]);

        if (propertyError) throw propertyError;
        if (!row) {
          if (!cancelled) { setProperty(null); setLoading(false); }
          return;
        }

        const { data: photos, error: photosError } = await supabase
          .from("property_images")
          .select("storage_path,sort_order")
          .eq("tenant_id", tenantId)
          .eq("property_id", row.id)
          .order("sort_order");
        if (photosError) throw photosError;

        const images = (photos ?? []).map((photo) => supabase.storage.from("property-images").getPublicUrl(photo.storage_path).data.publicUrl);
        if (cancelled) return;

        setProperty({
          id: row.id, slug: row.slug, title: row.title, purpose: row.purpose,
          price: Number(row.price), type: row.property_type, bedrooms: row.bedrooms,
          bathrooms: row.bathrooms, parking: row.parking_spaces, area: Number(row.area_sqm),
          fullAddress: row.full_address, neighborhood: row.neighborhood ?? "", city: row.city,
          state: row.state, description: row.description, image: images[0] ?? "",
          images, featured: row.featured, status: "publicado"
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
      } catch {
        if (!cancelled) { setProperty(null); setLoading(false); }
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [slug]);

  if (loading) return <main className="auth-loading"><span className="loading-mark">H</span><p>Carregando imóvel...</p></main>;
  if (!property) return <main className="not-found"><span className="eyebrow">IMÓVEL NÃO ENCONTRADO</span><h1>Este anúncio não está disponível.</h1><a className="button button-dark" href="/">Voltar à vitrine</a></main>;
  return <PropertyDetail property={property} company={company} />;
}
