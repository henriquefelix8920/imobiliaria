export type Database = {
  public: {
    Tables: {
      tenants: { Row: { id: string; name: string; slug: string; status: "active" | "suspended"; created_at: string }; Insert: { id?: string; name: string; slug: string; status?: "active" | "suspended" }; Update: Partial<{ name: string; status: "active" | "suspended" }> };
      tenant_members: { Row: { id: string; tenant_id: string; user_id: string; role: "owner" | "staff"; created_at: string }; Insert: { tenant_id: string; user_id: string; role?: "owner" | "staff" }; Update: Partial<{ role: "owner" | "staff" }> };
      tenant_settings: { Row: { tenant_id: string; primary_color: string; accent_color: string; heading_font: string; body_font: string; hero_title: string; hero_subtitle: string; whatsapp: string | null; logo_url: string | null }; Insert: { tenant_id: string }; Update: Partial<{ primary_color: string; accent_color: string; heading_font: string; body_font: string; hero_title: string; hero_subtitle: string; whatsapp: string | null; logo_url: string | null }> };
      properties: { Row: { id: string; tenant_id: string; slug: string; title: string; description: string; property_type: string; purpose: "venda" | "aluguel"; price: number; bedrooms: number; bathrooms: number; parking_spaces: number; area_sqm: number; full_address: string; neighborhood: string | null; city: string; state: string; status: "draft" | "published" | "sold" | "rented" | "archived"; featured: boolean; published_at: string | null; created_at: string; updated_at: string }; Insert: Omit<Database["public"]["Tables"]["properties"]["Row"], "id" | "created_at" | "updated_at"> & { id?: string }; Update: Partial<Database["public"]["Tables"]["properties"]["Insert"]> };
      property_images: { Row: { id: string; tenant_id: string; property_id: string; storage_path: string; alt_text: string; sort_order: number; created_at: string }; Insert: { tenant_id: string; property_id: string; storage_path: string; alt_text?: string; sort_order?: number }; Update: Partial<{ alt_text: string; sort_order: number }> };
    };
    Views: Record<string, never>;
    Functions: { bootstrap_initial_tenant: { Args: { p_name: string; p_slug: string; p_whatsapp?: string | null }; Returns: string } };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};