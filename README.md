# Previsto

Aplicação web privada para acompanhar compras parceladas e assinaturas de cartão de crédito, centralizar compromissos financeiros e prever despesas futuras sem depender de planilhas.

**Status:** MVP homologado localmente no M7. A configuração de produção integra o M8.

O Previsto é destinado inicialmente a um único usuário, com uso prioritário no computador e acesso responsivo pelo celular. Os dados são cadastrados manualmente e sincronizados entre dispositivos. Os valores representam compromissos previstos, não pagamentos realizados nem a fatura integral do cartão.

## Funcionalidades previstas (MVP)

- **Dashboard:** indicadores mensais, projeção de 12 meses, distribuição por categoria e cartão, comparação mensal e compromissos que terminam no mês.
- **Parceladas:** cadastro e acompanhamento de compras, inclusive antigas, com cronograma e saldo restante.
- **Assinaturas:** cobranças mensais, alterações de valor e cartão com vigência e cancelamento.
- **Cartões:** gerenciamento de múltiplos cartões e histórico do dia de vencimento e da antecedência do fechamento.
- **Configurações:** categorias compartilhadas e preferências de tema.

Acesso privado por e-mail e senha, sem cadastro público. Consulte o [PRD](docs/PRD.md) para o escopo completo e as regras de negócio.

## Stack tecnológica

| Camada                | Tecnologias                                           |
| --------------------- | ----------------------------------------------------- |
| Frontend              | React, TypeScript, Vite, React Router                 |
| Interface             | Tailwind CSS, shadcn/ui, Recharts                     |
| Formulários e datas   | React Hook Form, Zod, date-fns                        |
| Estado remoto         | TanStack Query                                        |
| Backend               | Supabase Auth, PostgreSQL, RLS                        |
| Testes e qualidade    | Vitest, Testing Library, Playwright, ESLint, Prettier |
| Ferramentas e entrega | pnpm, Supabase CLI, GitHub Actions, Vercel            |

## Desenvolvimento local

A versão de Node está em `.nvmrc` e a do pnpm em `package.json`. O Supabase CLI é uma dependência local, executada pelos scripts pnpm. As versões e os resultados da validação estão no [plano](docs/PLAN.md).

### Pré-requisitos

- Git, Node.js 22.23.4 e pnpm 11.15.1.
- Docker Engine em execução. O setup foi conferido com Docker 28.1.1.

### Execução local

1. Clonar o repositório e acessar sua raiz.
2. Instalar as dependências com `pnpm install --frozen-lockfile`.
3. Iniciar o Supabase local com `pnpm db:start`. Na primeira execução, o Docker baixa as imagens. O projeto local se chama `previsto` e utiliza as portas 54320 a 54324. Conferir conflitos com outros projetos antes de iniciar.
4. Copiar `.env.example` para `.env.local` e preencher apenas a URL local e a chave pública/publicável informadas pelo CLI. Chaves administrativas ficam fora do frontend.
5. Executar `pnpm dev` e acessar `http://127.0.0.1:5173`. O login exige uma conta local. Para uso manual, abra o Studio local em `http://127.0.0.1:54323`, acesse Authentication → Users → Add user e crie um usuário fictício com e-mail confirmado e senha.
6. Executar `pnpm check` para lint, formatação, tipos, teste de componente e build. Para conferir o build, usar `pnpm preview` e acessar `http://127.0.0.1:4173`.
7. Parar o backend local com `pnpm db:stop`, que preserva seus dados. O cadastro público está desabilitado.

Não utilizar credenciais ou dados reais de produção no desenvolvimento. Nunca versionar segredos.

## Registrar uma compra parcelada

Em **Parceladas**, informe a data da compra e confirme o mês de pagamento previsto da primeira parcela. Para registrar uma compra antiga, também é possível informar o número e o mês de uma parcela conhecida. Abra o cronograma na listagem para ver os vencimentos previstos e identificar meses em que falta histórico do cartão.

## Comandos disponíveis

| Comando                                    | Finalidade                                                        |
| ------------------------------------------ | ----------------------------------------------------------------- |
| `pnpm dev` / `pnpm build` / `pnpm preview` | Desenvolvimento, build e visualização local do build              |
| `pnpm lint` / `pnpm typecheck`             | Qualidade estática e tipagem                                      |
| `pnpm format` / `pnpm format:check`        | Formatação e verificação                                          |
| `pnpm test`                                | Testes unitários e de componentes                                 |
| `pnpm check`                               | Verificações estáticas, testes unitários e de componentes e build |
| `pnpm db:start` / `pnpm db:stop`           | Iniciar e parar o Supabase local                                  |

Em um Supabase local já iniciado, aplique as migrations pendentes com `pnpm exec supabase migration up --local`. O catálogo inicial é preparado para contas existentes pela migration e para novas contas no momento da criação.

Com o Supabase local ativo, instale o navegador com `pnpm exec playwright install chromium` e rode `pnpm test:e2e`. A suíte cria e remove sua própria conta fictícia pela API administrativa local. O servidor de teste recebe apenas a URL e a chave pública. O CI executa `pnpm check`, `pnpm test:db` e a suíte E2E em Chromium. Para regenerar os tipos, use `pnpm db:types > src/types/database.ts` e formate o arquivo com Prettier. Aplique migrations pendentes antes de gerar os tipos.

Para homologar os fluxos, execute `pnpm check`, `pnpm test:db` e `pnpm test:e2e` com o Supabase local. Os testes de banco trabalham em transações revertidas ao final. O Playwright cobre também o primeiro compromisso, a mudança de calendário com dados existentes e a troca de conta na mesma aba. Consulte a matriz do M7 no [plano](docs/PLAN.md#m7--homologação-integrada-do-mvp).

## Estrutura planejada

```text
previsto/
├── README.md
├── AGENTS.md
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   └── PLAN.md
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
- [PLAN.md](docs/PLAN.md): plano aprovado, progresso e evidências de validação.

Trabalhar em tarefas pequenas e autorizadas, validar localmente e utilizar Conventional Commits em inglês. O usuário gerencia branches, revisa alterações e realiza commits. Código em inglês; documentação e interface em português brasileiro.

## Produção e operação

Deploy previsto na Vercel a partir da branch `main`, com Supabase remoto e GitHub Actions para integração contínua. Previews hospedados desabilitados; `pnpm preview` permanece disponível localmente. Migrations de produção serão aplicadas manualmente e de forma controlada antes da publicação dependente.

Priorizar infraestrutura gratuita e subdomínio da Vercel. Backups externos semanais, com retenção dos últimos 12 backups bem-sucedidos; mecanismo e armazenamento a definir. Limites dos planos, credenciais, URL de produção e procedimentos operacionais serão verificados no provisionamento.
