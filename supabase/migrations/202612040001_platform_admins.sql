-- Server-only allowlist for platform administrators.
-- No end-user role receives direct table privileges; admin API routes use the service key.
create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.platform_admins enable row level security;
revoke all on table public.platform_admins from public, anon, authenticated;
grant all on table public.platform_admins to service_role;

comment on table public.platform_admins is
  'Platform-level administrators. Access only through trusted server routes using the Supabase service key.';

-- The first owner bootstrapped in this platform becomes its initial platform administrator.
-- This seeds the current master project; on a fresh database with no owner this inserts nothing.
insert into public.platform_admins (user_id)
select tm.user_id
from public.tenant_members tm
order by tm.created_at asc
limit 1
on conflict (user_id) do nothing;
