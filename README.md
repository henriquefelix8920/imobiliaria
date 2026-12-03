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
