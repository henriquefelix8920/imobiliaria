-- MVP multi-tenant schema.
-- Public URLs serve published listings; authenticated users can manage only their tenant.
create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now()
);

create table if not exists public.tenant_domains (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  domain text not null,
  verified_at timestamptz,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  unique (tenant_id, domain)
);
create unique index if not exists tenant_domains_domain_lower_uidx on public.tenant_domains (lower(domain));

create table if not exists public.tenant_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'staff' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);
create index if not exists tenant_members_user_idx on public.tenant_members(user_id);

create table if not exists public.tenant_settings (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  logo_url text,
  primary_color text not null default '#173f35',
  accent_color text not null default '#d8a85c',
  heading_font text not null default 'Manrope',
  body_font text not null default 'DM Sans',
  hero_title text not null default 'O lugar certo para chamar de seu.',
  hero_subtitle text not null default 'Imóveis selecionados para cada fase da sua vida.',
  hero_image_url text,
  whatsapp text,
  public_email text,
  public_phone text,
  public_address text,
  instagram_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  slug text not null,
  title text not null,
  description text not null default '',
  property_type text not null check (property_type in ('casa', 'apartamento', 'sobrado', 'terreno', 'comercial', 'rural', 'outro')),
  purpose text not null check (purpose in ('venda', 'aluguel')),
  price numeric(14,2) not null check (price >= 0),
  bedrooms integer not null default 0 check (bedrooms >= 0),
  bathrooms integer not null default 0 check (bathrooms >= 0),
  parking_spaces integer not null default 0 check (parking_spaces >= 0),
  area_sqm numeric(10,2) not null default 0 check (area_sqm >= 0),
  full_address text not null,
  neighborhood text,
  city text not null,
  state char(2) not null,
  postal_code text,
  latitude numeric(10,7),
  longitude numeric(10,7),
  status text not null default 'draft' check (status in ('draft', 'published', 'sold', 'rented', 'archived')),
  featured boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, slug),
  unique (tenant_id, id)
);
create index if not exists properties_tenant_status_idx on public.properties(tenant_id, status);
create index if not exists properties_public_search_idx on public.properties(purpose, city, neighborhood) where status = 'published';

create table if not exists public.property_images (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  property_id uuid not null,
  storage_path text not null,
  alt_text text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (property_id, storage_path),
  constraint property_images_same_tenant_fk
    foreign key (tenant_id, property_id)
    references public.properties(tenant_id, id) on delete cascade
);
create index if not exists property_images_property_idx on public.property_images(property_id, sort_order);

-- SECURITY INVOKER is deliberate: the membership table's own RLS policy limits
-- this helper to the current user's memberships. No service-role bypass here.
create or replace function private.current_user_tenant_ids()
returns setof uuid
language sql
stable
security invoker
set search_path = ''
as $$
  select tm.tenant_id
  from public.tenant_members as tm
  where tm.user_id = (select auth.uid());
$$;
grant execute on function private.current_user_tenant_ids() to authenticated;

alter table public.tenants enable row level security;
alter table public.tenant_domains enable row level security;
alter table public.tenant_members enable row level security;
alter table public.tenant_settings enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;

-- Tenant discovery is public only for active tenants and verified domains.
create policy "Public can discover active tenants"
on public.tenants for select to anon, authenticated
using (status = 'active');

create policy "Tenant members can update their tenant name"
on public.tenants for update to authenticated
using (id in (select private.current_user_tenant_ids()))
with check (id in (select private.current_user_tenant_ids()));


create policy "Public can resolve verified domains"
on public.tenant_domains for select to anon, authenticated
using (verified_at is not null);

-- Each user can read their own membership rows. This avoids recursive policies.
create policy "Members can read their own memberships"
on public.tenant_members for select to authenticated
using (user_id = (select auth.uid()));

create policy "Members can read public brand settings"
on public.tenant_settings for select to anon, authenticated
using (exists (
  select 1 from public.tenants t
  where t.id = tenant_settings.tenant_id and t.status = 'active'
));

create policy "Tenant members can update brand settings"
on public.tenant_settings for update to authenticated
using (tenant_id in (select private.current_user_tenant_ids()))
with check (tenant_id in (select private.current_user_tenant_ids()));

create policy "Visitors can read published properties"
on public.properties for select to anon, authenticated
using (status = 'published');

create policy "Tenant members can read all their properties"
on public.properties for select to authenticated
using (tenant_id in (select private.current_user_tenant_ids()));

create policy "Tenant members can create properties"
on public.properties for insert to authenticated
with check (tenant_id in (select private.current_user_tenant_ids()));

create policy "Tenant members can update properties"
on public.properties for update to authenticated
using (tenant_id in (select private.current_user_tenant_ids()))
with check (tenant_id in (select private.current_user_tenant_ids()));

create policy "Tenant members can delete properties"
on public.properties for delete to authenticated
using (tenant_id in (select private.current_user_tenant_ids()));

create policy "Visitors can read images of published properties"
on public.property_images for select to anon, authenticated
using (exists (
  select 1 from public.properties p
  where p.id = property_images.property_id and p.status = 'published'
));

create policy "Tenant members can read their property images"
on public.property_images for select to authenticated
using (tenant_id in (select private.current_user_tenant_ids()));

create policy "Tenant members can add property images"
on public.property_images for insert to authenticated
with check (tenant_id in (select private.current_user_tenant_ids()));

create policy "Tenant members can update property images"
on public.property_images for update to authenticated
using (tenant_id in (select private.current_user_tenant_ids()))
with check (tenant_id in (select private.current_user_tenant_ids()));

create policy "Tenant members can delete property images"
on public.property_images for delete to authenticated
using (tenant_id in (select private.current_user_tenant_ids()));

-- Public image bucket: intended only for public listing photos, never private documents.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-images',
  'property-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;

-- Object paths must start with the tenant UUID: <tenant_id>/<property_id>/<file>.
-- Public buckets allow public downloads. Authenticated tenant members may list their own
-- objects (needed by replace/upsert flows), while writes remain tenant-scoped.
create policy "Tenant members can list their listing images"
on storage.objects for select to authenticated
using (
  bucket_id = 'property-images'
  and (storage.foldername(name))[1] in (
    select tenant_id::text from private.current_user_tenant_ids()
  )
);

create policy "Tenant members can upload listing images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'property-images'
  and (storage.foldername(name))[1] in (
    select tenant_id::text from private.current_user_tenant_ids()
  )
);

create policy "Tenant members can update listing images"
on storage.objects for update to authenticated
using (
  bucket_id = 'property-images'
  and (storage.foldername(name))[1] in (
    select tenant_id::text from private.current_user_tenant_ids()
  )
)
with check (
  bucket_id = 'property-images'
  and (storage.foldername(name))[1] in (
    select tenant_id::text from private.current_user_tenant_ids()
  )
);

create policy "Tenant members can delete listing images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'property-images'
  and (storage.foldername(name))[1] in (
    select tenant_id::text from private.current_user_tenant_ids()
  )
);

-- Expose only the public tables used by the MVP Data API.
grant select on public.tenants, public.tenant_domains, public.tenant_settings, public.properties, public.property_images to anon, authenticated;
grant update (name) on public.tenants to authenticated;
grant select on public.tenant_members to authenticated;
grant insert, update, delete on public.properties, public.property_images to authenticated;
grant update on public.tenant_settings to authenticated;


-- One-time bootstrap for the first owner of this standalone installation.
-- It is unavailable after the first tenant exists, and is callable only by an
-- authenticated user. Keep it in the non-exposed private schema.
create or replace function private.bootstrap_initial_tenant(
  p_name text,
  p_slug text,
  p_whatsapp text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_tenant_id uuid;
begin
  if v_user_id is null then
    raise exception 'Autenticação obrigatória.';
  end if;

  if exists (select 1 from public.tenants) then
    raise exception 'A configuração inicial já foi realizada.';
  end if;

  if length(trim(coalesce(p_name, ''))) < 2 then
    raise exception 'Informe o nome da imobiliária.';
  end if;

  insert into public.tenants (name, slug)
  values (trim(p_name), lower(trim(p_slug)))
  returning id into v_tenant_id;

  insert into public.tenant_members (tenant_id, user_id, role)
  values (v_tenant_id, v_user_id, 'owner');

  insert into public.tenant_settings (tenant_id, whatsapp)
  values (v_tenant_id, nullif(regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g'), ''));

  return v_tenant_id;
end;
$$;

revoke all on function private.bootstrap_initial_tenant(text, text, text) from public;
revoke all on function private.bootstrap_initial_tenant(text, text, text) from anon;
grant execute on function private.bootstrap_initial_tenant(text, text, text) to authenticated;
