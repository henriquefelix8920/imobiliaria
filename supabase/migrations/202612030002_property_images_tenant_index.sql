-- Cover the composite tenant/property foreign key and the tenant_id FK.
create index if not exists property_images_tenant_property_idx
  on public.property_images (tenant_id, property_id);
