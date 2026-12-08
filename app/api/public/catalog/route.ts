import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { demoCompany, demoProperties } from "@/lib/demo-data";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const hostname = request.nextUrl.hostname.toLowerCase();
    const admin = createSupabaseAdminClient();

    const { data: domain, error: domainError } = await admin
      .from("tenant_domains")
      .select("tenant_id")
      .eq("domain", hostname)
      .not("verified_at", "is", null)
      .maybeSingle();

    if (domainError) throw domainError;
    if (!domain?.tenant_id) {
      return NextResponse.json({ error: "Este domínio ainda não está vinculado a uma imobiliária." }, { status: 404 });
    }

    const { data: tenant, error: tenantError } = await admin
      .from("tenants")
      .select("id,name,status")
      .eq("id", domain.tenant_id)
      .maybeSingle();

    if (tenantError) throw tenantError;
    if (!tenant || tenant.status !== "active") {
      return NextResponse.json({ error: "Esta vitrine não está disponível." }, { status: 404 });
    }

    const slug = request.nextUrl.searchParams.get("slug");
    let rows: any[] = [];

    if (slug) {
      const { data: row, error } = await admin
        .from("properties")
        .select("*")
        .eq("tenant_id", tenant.id)
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();
      if (error) throw error;
      if (!row) return NextResponse.json({ error: "Imóvel não encontrado." }, { status: 404 });
      rows = [row];
    } else {
      const { data, error } = await admin
        .from("properties")
        .select("*")
        .eq("tenant_id", tenant.id)
        .eq("status", "published")
        .order("published_at", { ascending: false });
      if (error) throw error;
      rows = data ?? [];
    }

    const { data: settings, error: settingsError } = await admin
      .from("tenant_settings")
      .select("*")
      .eq("tenant_id", tenant.id)
      .maybeSingle();
    if (settingsError) throw settingsError;

    const propertyIds = rows.map((row) => row.id);
    const { data: photos, error: photosError } = propertyIds.length
      ? await admin
          .from("property_images")
          .select("property_id,storage_path,sort_order")
          .eq("tenant_id", tenant.id)
          .in("property_id", propertyIds)
          .order("sort_order")
      : { data: [], error: null };

    if (photosError) throw photosError;

    const imagesByProperty = new Map<string, string[]>();
    (photos ?? []).forEach((photo: { property_id: string; storage_path: string }) => {
      const url = admin.storage.from("property-images").getPublicUrl(photo.storage_path).data.publicUrl;
      imagesByProperty.set(photo.property_id, [...(imagesByProperty.get(photo.property_id) ?? []), url]);
    });

    const properties = rows.map((row) => {
      const images = imagesByProperty.get(row.id) ?? [];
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

    const company = {
      ...demoCompany,
      name: tenant.name,
      tagline: settings?.hero_subtitle ?? demoCompany.tagline,
      whatsapp: settings?.whatsapp ?? "",
      email: settings?.public_email ?? "",
      address: settings?.public_address ?? "",
      primaryColor: settings?.primary_color ?? demoCompany.primaryColor,
      accentColor: settings?.accent_color ?? demoCompany.accentColor,
      heroTitle: settings?.hero_title ?? demoCompany.heroTitle,
      heroSubtitle: settings?.hero_subtitle ?? demoCompany.heroSubtitle
    };

    return NextResponse.json(
      { company, properties, property: properties[0] ?? null },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "Não foi possível carregar esta vitrine." }, { status: 500 });
  }
}
