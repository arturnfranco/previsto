# Previsto

Aplicação web privada para acompanhar compras parceladas e assinaturas de cartão de crédito, centralizar compromissos financeiros e prever despesas futuras sem depender de planilhas.

**Status:** planejamento inicial concluído; implementação ainda não iniciada.

O Previsto é destinado inicialmente a um único usuário, com uso prioritário no computador e acesso responsivo pelo celular. Os dados são cadastrados manualmente e sincronizados entre dispositivos. Os valores representam compromissos previstos, não pagamentos realizados nem a fatura integral do cartão.

## Funcionalidades previstas (MVP)

- **Dashboard:** indicadores mensais, projeção de 12 meses, distribuição por categoria e cartão, comparação mensal e compromissos que terminam no mês.
- **Parceladas:** cadastro e acompanhamento de compras, inclusive antigas, com cronograma e saldo restante.
- **Assinaturas:** recorrências mensais e anuais, alterações de valor e cartão com vigência e cancelamento.
- **Cartões:** gerenciamento de múltiplos cartões e histórico de fechamento e vencimento.
- **Configurações:** categorias compartilhadas e preferências de tema.

Acesso privado por e-mail e senha, sem cadastro público. Consulte o [PRD](docs/PRD.md) para o escopo completo e as regras de negócio.

## Stack tecnológica

| Camada | Tecnologias |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router |
| Interface | Tailwind CSS, shadcn/ui, Recharts |
| Formulários e datas | React Hook Form, Zod, date-fns |
| Estado remoto | TanStack Query |
| Backend | Supabase Auth, PostgreSQL, RLS |
| Testes e qualidade | Vitest, Testing Library, Playwright, ESLint, Prettier |
| Ferramentas e entrega | pnpm, Supabase CLI, GitHub Actions, Vercel |

## Desenvolvimento local

> **Instruções planejadas:** os scripts, dependências e arquivos de configuração serão criados e validados durante a implementação. Os comandos abaixo ainda não foram testados neste repositório.

### Pré-requisitos

- Git, Node.js e pnpm (versões compatíveis a fixar no setup).
- Supabase CLI e ambiente de containers compatível com Docker.

### Execução prevista

1. Clonar o repositório e acessar sua raiz.
2. Instalar as dependências com `pnpm install`.
3. Iniciar o Supabase local com `pnpm db:start` e preparar o banco conforme as migrations e instruções de setup.
4. Criar o arquivo de configuração local a partir de `.env.example`, utilizando a URL e a chave pública do Supabase local.
5. Configurar uma conta de teste local conforme as instruções que serão documentadas no setup.
6. Executar `pnpm dev` e acessar a URL informada pelo Vite.

Não utilizar credenciais ou dados reais de produção no desenvolvimento. Nunca versionar segredos.

## Comandos previstos

| Comando | Finalidade |
| --- | --- |
| `pnpm dev` / `pnpm build` / `pnpm preview` | Desenvolvimento, build e visualização local do build |
| `pnpm lint` / `pnpm typecheck` | Qualidade estática e tipagem |
| `pnpm format` / `pnpm format:check` | Formatação e verificação |
| `pnpm test` | Testes unitários e de componentes |
| `pnpm test:e2e` / `pnpm test:db` | Testes de fluxos críticos e banco |
| `pnpm check` | Verificações estáticas, testes unitários e de componentes e build |
| `pnpm db:start` / `pnpm db:stop` | Iniciar e parar o Supabase local |
| `pnpm db:reset` / `pnpm db:types` | Recriar o banco local (apaga dados locais) e gerar tipos |

## Estrutura planejada

```text
previsto/
├── README.md
├── AGENTS.md
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   └── PLAN.md          # a elaborar pelo Codex
├── src/
│   ├── app/
│   ├── features/
│   ├── domain/
│   ├── components/
│   ├── lib/
│   ├── hooks/
│   └── types/
├── supabase/migrations/
├── tests/e2e/
└── .github/workflows/
```

## Documentação e contribuição

- [PRD.md](docs/PRD.md): requisitos, escopo, regras e critérios de aceitação.
- [ARCHITECTURE.md](docs/ARCHITECTURE.md): decisões técnicas, modelagem, segurança e infraestrutura.
- [AGENTS.md](AGENTS.md): instruções de engenharia e fluxo de trabalho para agentes.
- `docs/PLAN.md`: plano de implementação a elaborar e aprovar antes do desenvolvimento.

Trabalhar em tarefas pequenas e autorizadas, validar localmente e utilizar Conventional Commits em inglês. O usuário gerencia branches, revisa alterações e realiza commits. Código em inglês; documentação e interface em português brasileiro.

## Produção e operação

Deploy previsto na Vercel a partir da branch `main`, com Supabase remoto e GitHub Actions para integração contínua. Previews hospedados desabilitados; `pnpm preview` permanece disponível localmente. Migrations de produção serão aplicadas manualmente e de forma controlada antes da publicação dependente.

Priorizar infraestrutura gratuita e subdomínio da Vercel. Backups externos semanais, com retenção dos últimos 12 backups bem-sucedidos; mecanismo e armazenamento a definir. Limites dos planos, credenciais, URL de produção e procedimentos operacionais serão verificados no provisionamento.