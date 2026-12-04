-- Public property data must be served through the host-scoped server route.
-- Browser clients retain access only to their own tenant after authentication.
drop policy if exists "Public can discover active tenants" on public.tenants;
drop policy if exists "Public can resolve verified domains" on public.tenant_domains;
drop policy if exists "Members can read public brand settings" on public.tenant_settings;
drop policy if exists "Visitors can read published properties" on public.properties;
drop policy if exists "Visitors can read images of published properties" on public.property_images;

create policy "Tenant members can read their tenant"
on public.tenants for select to authenticated
using (id in (select tenant_id from private.current_user_tenant_ids()));

create policy "Tenant members can read their brand settings"
on public.tenant_settings for select to authenticated
using (tenant_id in (select tenant_id from private.current_user_tenant_ids()));

revoke select on table public.tenants from anon;
revoke select on table public.tenant_domains from anon, authenticated;
revoke select on table public.tenant_settings from anon;
revoke select on table public.properties from anon;
revoke select on table public.property_images from anon;

-- The server-side public catalog uses service_role after checking the verified Host.
-- Authenticated browser users still manage only their own tenant through the existing RLS policies.
