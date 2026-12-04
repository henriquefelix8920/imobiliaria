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
        const response = await fetch("/api/public/catalog?slug=" + encodeURIComponent(slug), { cache: "no-store" });
        if (!response.ok) {
          if (!cancelled) { setProperty(null); setLoading(false); }
          return;
        }

        const result = await response.json() as {
          property?: Property | null;
          company?: Partial<typeof demoCompany>;
        };
        if (cancelled) return;
        setProperty(result.property ?? null);
        setCompany({ ...demoCompany, ...(result.company ?? {}) });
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
