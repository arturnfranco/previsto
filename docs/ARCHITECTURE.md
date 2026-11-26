# Previsto — Arquitetura

**Versão:** 1.0 — para aprovação  
**Data:** 26/11/2026  
**Referência:** `docs/PRD.md` v1.1

## 1. Objetivos e decisões

SPA responsiva, privada, para uso pessoal, com backend gerenciado. Priorizar simplicidade, segurança, precisão monetária, manutenção e testes. Sem servidor de aplicação próprio, SSR, microsserviços, filas, tarefas de geração mensal de cobranças ou modo offline. Não antecipar o Personal Hub.

Aplicar KISS, YAGNI, separação de responsabilidades, fonte única para regras financeiras, tipagem estrita e configuração reproduzível. Código e identificadores em inglês; documentação e interface em português brasileiro.

## 2. Stack aprovada

| Responsabilidade | Tecnologia |
|---|---|
| Linguagem e frontend | TypeScript, React, Vite |
| Interface | Tailwind CSS, shadcn/ui |
| Rotas | React Router |
| Gráficos | Recharts |
| Formulários e validação | React Hook Form, Zod |
| Calendário | date-fns |
| Estado remoto | TanStack Query |
| Backend e identidade | Supabase SDK, Auth e API |
| Persistência | PostgreSQL, RLS |
| Testes | Vitest, Testing Library, Playwright |
| Qualidade | ESLint, Prettier |
| Pacotes | pnpm |
| Versionamento e CI | GitHub, GitHub Actions |
| Hospedagem | Vercel |

Selecionar versões estáveis e compatíveis no setup; fixar versão de Node e pnpm e versionar lockfile. Não introduzir dependências adicionais sem justificativa. Supabase CLI e runtime de containers compatível com Docker para desenvolvimento local; não containerizar o frontend sem necessidade.

## 3. Arquitetura lógica

```mermaid
flowchart TD
  U[Desktop / celular] --> SPA[React SPA na Vercel]
  SPA --> F[Features e hooks]
  F --> D[Domínio financeiro puro]
  F --> Q[TanStack Query / acesso a dados]
  Q --> S[Supabase SDK via HTTPS]
  S --> A[Supabase Auth]
  S --> P[PostgreSQL com RLS]
```

- Apresentação: componentes, páginas, formulários e gráficos; não duplicar cálculos.
- Features: orquestração de fluxos, consultas, mutações, validação e adaptação dos dados.
- Domínio: funções puras de dinheiro, calendário, parcelas, recorrências e projeções; não importar React ou SDK.
- Infraestrutura: cliente Supabase, tipos gerados e acesso aos dados. Não criar uma API própria.
- Estado local de UI em React; estado remoto em TanStack Query. Invalidar consultas afetadas após mutações e limpar cache ao sair. Não persistir dados financeiros no armazenamento local. Tema pode ser armazenado localmente; sincronização de tema entre dispositivos não é requisito.

## 4. Organização do repositório

```text
previsto/
├── README.md
├── AGENTS.md
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   └── PLAN.md
├── src/
│   ├── app/{router,providers,layouts}/
│   ├── features/{auth,dashboard,purchases,subscriptions,cards,settings}/
│   ├── domain/{money,billing,installments,recurrence,projections}/
│   ├── components/{ui,shared}/
│   ├── lib/supabase/
│   ├── hooks/
│   ├── types/
│   └── main.tsx
├── supabase/migrations/
├── tests/e2e/
├── .github/workflows/
├── .env.example
├── .gitignore
├── package.json
└── pnpm-lock.yaml
```

Estrutura orientativa: criar diretórios quando necessários. Testes unitários e de componentes podem ficar próximos ao código. Rotas privadas para dashboard, compras, assinaturas, cartões e configurações; login público sem acesso a dados. Configurar fallback da SPA na Vercel para navegação direta em rotas.

## 5. Modelo de dados

Modelo lógico inicial; nomes e campos técnicos abaixo são decisões de implementação propostas para aprovação. IDs UUID, chaves estrangeiras, datas civis `date`, valores em centavos inteiros, timestamps técnicos com fuso. Todas as tabelas privadas têm `user_id` ligado a Auth. Não criar tabela de perfis.

| Tabela | Campos essenciais |
|---|---|
| `cards` | id, user_id, name, institution, color, active |
| `card_calendars` | id, user_id, card_id, closing_lead_days, due_day, effective_from |
| `categories` | id, user_id, name, active |
| `purchases` | id, user_id, card_id, category_id, description, total_amount_cents, installment_count, purchase_date (nullable na modalidade antiga), first_invoice_month, notes |
| `subscriptions` | id, user_id, category_id, name, recurrence, start_date, end_date (nullable), notes |
| `subscription_versions` | id, user_id, subscription_id, card_id, amount_cents, effective_from |

```mermaid
erDiagram
  CARDS ||--o{ CARD_CALENDARS : has
  CARDS ||--o{ PURCHASES : funds
  CATEGORIES ||--o{ PURCHASES : classifies
  CATEGORIES ||--o{ SUBSCRIPTIONS : classifies
  SUBSCRIPTIONS ||--|{ SUBSCRIPTION_VERSIONS : has
  CARDS ||--o{ SUBSCRIPTION_VERSIONS : funds
```

- `first_invoice_month` representa o primeiro dia do mês de referência confirmado; a modalidade de entrada não precisa ser persistida se os dados normalizados forem suficientes. Valor individual informado é convertido em total exato.
- Dia nominal e mês anual da assinatura são derivados de `start_date`; não duplicar esses campos como fontes independentes.
- Calendários e versões: unicidade por entidade e data de vigência; versão aplicável é a mais recente cuja vigência não excede a data de referência. Na versão inicial, registrar a data informada pelo usuário a partir da qual o calendário é conhecido. Recusar vigência duplicada. Inserir novas vigências sem substituir as que já estão agendadas.
- Restrições de domínio: valores positivos e limites do PRD, parcelas 2–120, dia de vencimento de 1 a 31, antecedência de fechamento em dias corridos inteiros positivos, periodicidade mensal/anual, categoria obrigatória, limites de texto.
- Chaves estrangeiras devem impedir referências entre proprietários (por exemplo, FKs compostas com `user_id`). Índices em FKs, proprietário e vigências. Restringir exclusão de cartões e categorias vinculados, inclusive cartões em versões históricas. Exclusão confirmada de assinatura pode remover versões dependentes; exclusão de compra remove suas ocorrências derivadas.
- Criar entidade e versão inicial atomicamente; alterações envolvendo múltiplos registros devem ser transacionais, usando função SQL/RPC quando necessário. Validar novos vínculos ativos também no banco; preservar vínculos antigos ao editar outros campos. Não confiar exclusivamente em Zod.
- Categorias iniciais do PRD devem ser provisionadas de forma idempotente para a conta, sem dados financeiros fictícios. Seeds de teste apenas no ambiente local.

## 6. Motor financeiro

Calcular sob demanda no domínio TypeScript a partir dos registros e históricos. Persistir ocorrências específicas apenas se necessário para preservar histórico; justificar e documentar eventual tabela adicional antes de implementar. Não materializar recorrências indefinidas.

### 6.1 Dinheiro e datas

Usar inteiros em centavos em todas as operações; validar limites e inteiros seguros. Converter entrada decimal sem depender de multiplicação de ponto flutuante imprecisa. Formatar BRL apenas na apresentação. Para total T e N parcelas, distribuir resto nas primeiras parcelas. Exemplo: 10000/3 → 3334, 3333, 3333. Rejeitar parcela zero e total calculado acima do limite.

Representar datas civis sem conversão UTC que altere o dia. Centralizar relógio/data atual e permitir injeção nos testes. Ajustar dias inexistentes ao último dia válido, preservando o nominal. Não ajustar feriados. Usar America/Recife para determinar a data e o mês atuais no frontend e na validação de vigências pelo banco.

### 6.2 Faturas e parcelas

Para cada mês, calcular o vencimento pelo dia nominal do cartão e ajustar ao último dia válido, quando necessário. Subtrair a antecedência em dias corridos para obter a data de fechamento. Para a sugestão inicial, usar a primeira fatura cujo fechamento seja estritamente posterior à data da compra. Por exemplo, vencimento no dia 10 e fechamento 7 dias antes fazem a fatura de dezembro fechar em 03/12. Compras de 20/11 e 01/12 entram em dezembro. Compras de 03/12 ou 05/12 entram em janeiro.

O mês de pagamento previsto escolhido ou confirmado pelo usuário é a referência das parcelas consecutivas. Cadastro pela parcela k no mês M infere M − (k−1) meses. Edição explícita recalcula o cronograma completo; mudança de data/cartão sugere novamente o mês inicial quando houver dados suficientes.

Alterações de calendário têm vigência atual ou futura. Preservar meses das parcelas existentes e vencimentos históricos; aplicar novo dia aos futuros. Não reatribuir parcelas a outros meses por alteração do fechamento. Avaliar a necessidade de persistir âncoras ou ocorrências históricas se o cálculo versionado não for suficiente. No mês da vigência, manter o vencimento anterior se ele ou o novo dia ajustado cair antes da vigência. Sinalizar a ausência de histórico quando o dia não puder ser calculado.

### 6.3 Assinaturas

Gerar ocorrências mensais ou anuais a partir da primeira cobrança até a janela consultada; não gerar antes do início nem na data de cancelamento ou depois. Selecionar preço e cartão pela data de cobrança, depois calendário vigente nessa data para determinar fatura. Preservar cobranças anteriores mesmo quando vencem após cancelamento. Alterações de preço/cartão apenas atuais ou futuras; cancelamento admite data retroativa. Renovação anual integral no mês de vencimento.

### 6.4 Projeções

Normalizar ocorrências em uma representação comum (tipo, origem, cartão, categoria, valor em centavos, vencimento, mês de referência e número da parcela quando aplicável). Aplicar filtros à ocorrência, não apenas ao cartão atual da assinatura. Reutilizar agregadores para indicadores, gráfico, tabela e listas. Consultar mês anterior e janela de 12 meses; saldo futuro de parcelas sem limite de horizonte. Gerar cobranças cuja data original possa anteceder a janela de vencimentos. Não gerar cobranças infinitas. Comparações e status conforme PRD. Não tratar vencimento como pagamento.

## 7. Segurança

Supabase Auth com e-mail e senha, uma conta criada administrativamente, cadastro público desabilitado. Sessão persistente, renovação e logout. Proteger rotas e evitar renderização de dados antes da validação da sessão. RLS habilitada em todas as tabelas privadas; políticas de SELECT, INSERT, UPDATE e DELETE limitadas ao proprietário autenticado (`auth.uid()`), incluindo `WITH CHECK`. Restringir funções/RPC e privilégios; evitar `SECURITY DEFINER` sem necessidade e revisão. Testar acesso anônimo e acesso cruzado entre contas de teste. Nunca confiar em identificador enviado pelo cliente como autorização.

Frontend recebe apenas URL e chave pública/publicável do Supabase. Chaves administrativas, senha do banco e credenciais de backup não entram no bundle, logs ou Git. `.env.example` contém placeholders; arquivos locais com segredos ignorados. Não armazenar dados de cartão sensíveis. Não usar dados reais em testes. HTTPS em produção.

## 8. Ambientes e entrega

| Aspecto | Local | Produção |
|---|---|---|
| Frontend | Vite | Vercel, subdomínio inicial |
| Backend | Supabase CLI local | Projeto Supabase remoto |
| Dados | Fictícios | Reais |
| Configuração | Variáveis locais | Variáveis de produção na Vercel |

Sem previews remotos: configurar integração para não publicar branches de PR. Validar localmente e no CI antes do merge. GitHub Actions executa instalação com lockfile congelado, lint, formatação, typecheck, testes e build; testes de banco e E2E em ambiente isolado com Supabase local. Não disponibilizar segredos de produção ao CI de PR.

Migrations SQL versionadas, testadas por reset local e aplicadas manualmente em produção antes do merge/publicação dependente. Verificar compatibilidade com a versão ainda publicada; para alterações incompatíveis, dividir migrations e deploy em etapas seguras. Fazer backup antes de mudanças destrutivas; não executar reset remoto. Após deploy, validar login e fluxos essenciais. Reverter frontend não reverte banco automaticamente.

## 9. Backups e operação

Backup externo semanal, retenção dos últimos 12 backups bem-sucedidos, além dos recursos disponíveis no Supabase. Escolha de armazenamento e mecanismo de execução na configuração da infraestrutura. Exigir acesso privado, criptografia, proteção de credenciais, verificação de sucesso e teste de restauração em ambiente isolado. Definir cobertura de dados, esquema e recuperação da conta Auth; não presumir que um dump padrão inclui tudo. Não guardar dumps no Git ou artefatos públicos. Documentar procedimento de recuperação e descarte seguro de cópias antigas. Não implementar interface de backup.

Priorizar planos gratuitos. Limites comerciais, disponibilidade de backups gerenciados e condições de uso ainda não verificados; confirmar antes de provisionar. Nenhum serviço pago sem aprovação.

## 10. Estratégia de testes

- Vitest: centavos, arredondamento, limites, datas curtas/bissextas, fechamento, virada de ano, compras antigas, versões, cancelamento, recorrência anual, filtros, saldo futuro, comparação com zero e status. Cobrir critérios do PRD.
- Testing Library: formulários, validação, estados vazios/erro/carregamento, filtros, confirmação de exclusão e tema.
- Playwright: login/logout, CRUD crítico, cadastro de compra antiga, assinatura, atualização de dashboard e navegação responsiva.
- Banco: migrations, integridade, atomicidade, restrições, RLS e referências entre proprietários. Testar acesso anônimo e duas contas fictícias.

Sem percentual arbitrário de cobertura global. Priorizar regras financeiras e segurança. Testes determinísticos com datas fixas e dados isolados.

## 11. Comandos e fluxo de trabalho

| Comando | Finalidade |
|---|---|
| `pnpm dev`, `pnpm build`, `pnpm preview` | Desenvolvimento, build e visualização local do build |
| `pnpm lint`, `pnpm format`, `pnpm format:check`, `pnpm typecheck` | Qualidade estática |
| `pnpm test` | Testes unitários e de componentes |
| `pnpm test:e2e`, `pnpm test:db` | Fluxos críticos e banco |
| `pnpm check` | Lint, formatação, tipos, testes unitários/componentes e build |
| `pnpm db:start`, `pnpm db:stop`, `pnpm db:reset`, `pnpm db:types` | Operações locais e geração de tipos |

`pnpm preview` é local e não contradiz a desativação dos previews da Vercel. Versionar tipos gerados e atualizar após migrations. Trabalhar em branches, PRs e commits pequenos; executar `pnpm check` e testes adicionais aplicáveis antes de concluir tarefas. Não avançar marcos sem aprovação. `docs/PLAN.md` será elaborado pelo Codex após leitura das especificações.

## 12. Pendências e limites da especificação

As decisões principais estão aprovadas; não há infraestrutura provisionada ou código validado por este documento. As regras de transição, início do histórico, vigências duplicadas e fuso foram aprovadas no M3 e constam nas seções 5 e 6. O modelo lógico e os mecanismos técnicos detalhados são propostas derivadas das decisões aprovadas, sujeitos à revisão deste documento. Definir armazenamento e execução dos backups na configuração, verificar planos e ambiente local. Mudanças de comportamento devem atualizar o PRD mediante aprovação; mudanças arquiteturais relevantes devem atualizar este documento.
