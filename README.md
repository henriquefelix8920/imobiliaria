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
2. Apply the SQL migration in supabase/migrations/202612030001_initial_schema.sql to that project.
3. Add these environment variables to local development and Vercel: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, and SUPABASE_SECRET_KEY (server-only; never add the NEXT_PUBLIC_ prefix).
4. In Supabase Auth, configure the site URL and redirect URL /auth/callback for local development and the deployed domain. Disable email confirmation only for a disposable demo, or keep it enabled and verify the mailbox.
5. Create the first Auth account from /login. After signing in, open /painel and complete the one-time first-tenant setup.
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
