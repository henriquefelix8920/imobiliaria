# Imobiliária

Plataforma multi-imobiliária para publicar imóveis em domínios próprios e gerenciar anúncios por um painel administrativo.

## Escopo do MVP

- Vitrine pública com busca e filtros para venda e aluguel.
- Página de detalhes de cada imóvel com galeria, endereço completo, mapa e CTA de WhatsApp.
- Painel para proprietários e funcionários com contas individuais.
- Cadastro, edição, publicação e arquivamento de imóveis.
- Personalização de marca (logotipo, cores, tipografia, banner e textos).
- Arquitetura multi-tenant: os dados de cada imobiliária são isolados por políticas RLS.
- Domínio personalizado por imobiliária.

## Stack

- Next.js App Router + TypeScript
- Supabase (Postgres, Auth e Storage)
- Vercel (deploy e domínios)

## Desenvolvimento local

1. Instale Node.js LTS e npm.
2. Execute `npm install`.
3. Copie `.env.example` para `.env.local` e preencha as variáveis quando houver um projeto Supabase.
4. Execute `npm run dev` e abra http://localhost:3000.

O repositório começa com uma demonstração navegável e dados de exemplo. O backend real só deve ser ativado depois de configurar o projeto Supabase e aplicar a migração SQL. A interface demonstrativa não é um sistema de autenticação nem deve receber dados reais.

## Estrutura

- `app/`: rotas e estilos globais.
- `components/`: componentes de interface.
- `lib/`: dados demonstrativos, formatação e utilitários.
- `supabase/migrations/`: esquema multi-tenant, políticas RLS e bucket de imagens.

## Segurança antes de produção

- Nunca exponha uma chave Supabase `service_role`/secret no navegador.
- Aplique a migração e valide políticas RLS com pelo menos duas imobiliárias de teste.
- Ative backups e configure limites de upload.
- Configure os domínios após conectar o projeto Vercel.
- Substitua os dados de demonstração pelo acesso real ao Supabase antes de cadastrar clientes.


## First-time setup

1. Create a dedicated Supabase project for this repository. Do not reuse a database that belongs to another product.
2. Apply all SQL migrations in `supabase/migrations` in filename order, including the initial schema, tenant indexes, and `platform_admins`.
3. Add these environment variables to local development and Vercel: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, and SUPABASE_SECRET_KEY (server-only; never add the NEXT_PUBLIC_ prefix).
4. In Supabase Auth, configure the site URL and redirect URL /auth/callback for local development and the deployed domain. Disable email confirmation only for a disposable demo, or keep it enabled and verify the mailbox.
5. Create the first Auth account from `/login`. After signing in, open `/painel` and complete the one-time first-tenant setup. In a fresh database, this first owner is also registered as the initial platform administrator.
6. Create a listing, upload photos, publish it, and confirm it appears on the public homepage.

The SUPABASE_SECRET_KEY is used only by the protected /api/bootstrap route to create the initial tenant and owner membership. It must remain a server environment variable. Never paste it into GitHub or client-side code.

## Current functional scope

- Real Supabase email/password authentication and session cookies.
- One-time first-owner setup for a fresh database.
- Property create/edit, publish/unpublish, and delete.
- Multi-image uploads to the public listing-images bucket.
- Persistent brand color, hero text, company name and WhatsApp settings.
- Public listing and detail routes reading published properties from Supabase.
- Google Maps embed based on the full property address.

Employee invitations, advanced role management, logo/banner uploads, geocoding coordinates, and custom-domain onboarding still need a follow-up implementation pass.


## Platform administrator

- The internal control panel is available at `/central`.
- Access is granted only to accounts listed in `public.platform_admins`. The table has RLS enabled and no direct grants for `anon` or `authenticated`; server routes read it with the Supabase secret key.
- The platform admin can create tenants, optionally invite/link an owner, register a custom domain as pending, and suspend/reactivate a tenant.
- Owner invitation links return to `/auth/callback`. Keep the Supabase Auth redirect allow-list limited to the production site and the required Vercel preview pattern.
- An existing account already assigned to another tenant cannot be reused as the owner of a second tenant in this MVP. Use a distinct account per real-estate agency until a tenant-switcher is implemented.

## Custom domain lifecycle

1. Register the domain in the platform admin panel. It remains marked as pending.
2. Add the domain to the shared Vercel project and configure the exact DNS records that Vercel returns.
3. Wait until Vercel confirms the domain and HTTPS certificate.
4. Mark the matching `tenant_domains.verified_at` only after that verification; the public site resolves tenants only from a verified hostname match. The public catalogue is returned by `/api/public/catalog`, which checks the request hostname server-side.
5. Never use the "first active tenant" fallback for a hostname that has not been verified. This avoids serving one customer's listings on another customer's domain.

The first production Vercel hostnames for the Paraíso Lares tenant are seeded in the master Supabase database. New customer domains still need the Vercel/DNS verification step; this MVP does not automate that process yet.

## Current platform limits

- The platform administrator and tenant registration flow are implemented, but domain attachment/DNS verification is still a manual operational step.
- Tenant switching for one user across multiple agencies is not enabled; use a separate owner account per agency for now.
- Subscription billing, payment collection, automated suspension for overdue invoices, employee invitations, and full domain lifecycle automation are not implemented yet.
- Before commercial operation, use a Vercel plan that permits commercial use and validate tenant isolation with separate owner accounts.


## Public data isolation

- Public browser code does not query the tenants, brand settings, properties, or property-image tables directly. It requests `/api/public/catalog`.
- The API route reads the request hostname, finds a verified `tenant_domains` row, checks that the tenant is active, and returns only that tenant's published listings and images.
- Apply `202612040002_domain_scoped_public_inventory.sql` together with the server-side catalogue code when promoting this release. It removes anonymous direct SELECT permissions and public table policies; applying it before the new API-backed frontend is deployed would break the currently published frontend.
