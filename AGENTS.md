# AGENTS.md — Previsto

Versão 1.0 · 26/11/2026

Instruções permanentes para agentes que trabalham neste repositório. Aplicam-se a planejamento, implementação, revisão e manutenção.

## Parte I — Diretrizes gerais de engenharia

### 1. Contexto e escopo

- Antes de alterar arquivos, leia as instruções aplicáveis, as especificações relevantes, o plano (se existir) e o código afetado. Inspecione o estado do Git e preserve alterações preexistentes do usuário.
- Execute somente a tarefa ou milestone autorizada. Não avance automaticamente para a próxima etapa.
- Se a solicitação for exclusivamente de análise ou planejamento, não implemente código.
- Planeje internamente tarefas simples. Para tarefas complexas ou de alto risco, apresente plano, dependências, riscos e critérios de aceitação e aguarde aprovação.
- Em caso de conflito entre requisitos, arquitetura, plano ou solicitação, explicite a divergência e peça esclarecimento antes de implementar a parte afetada. Não invente requisitos.

### 2. Autonomia e limites

- **Autônomo:** criar funções, componentes e testes; escolher nomes; executar verificações locais; corrigir problemas da própria implementação; realizar pequenos refatoramentos necessários à tarefa, reportando-os.
- **Requer aprovação:** alterar produto, arquitetura, segurança, escopo ou regras de negócio; introduzir dependências não previstas; realizar refatorações não necessárias; modificar especificações aprovadas.
- **Proibido sem autorização específica:** operar sobre produção, aplicar migrations remotas ou realizar operações destrutivas em produção. Nunca exponha segredos ou dados sensíveis.
- Resolva autonomamente detalhes técnicos reversíveis que não alterem decisões aprovadas e reporte-os. Pergunte quando houver impacto relevante em produto, arquitetura ou segurança.
- Sugira melhorias fora do escopo separadamente; não as implemente nem as acrescente automaticamente ao plano.

### 3. Qualidade do código

- Priorize KISS, YAGNI, coesão, baixo acoplamento e separação de responsabilidades. Aplique DRY e SOLID quando trouxerem benefício concreto; evite abstrações prematuras.
- Respeite padrões existentes e prefira mudanças pequenas, coesas e revisáveis. Não reescreva código não relacionado nem imponha limites artificiais de tamanho de arquivos ou funções.
- Preserve tipagem estrita; evite `any`, casts e supressões injustificadas. Valide entradas e contratos nas fronteiras apropriadas.
- Trate falhas explicitamente; não esconda erros nem introduza fallbacks que produzam resultados incorretos.
- Mantenha comentários em inglês, apenas para explicar motivos, decisões ou regras não evidentes.
- Considere segurança, privacidade, acessibilidade e testabilidade desde a implementação. Não registre credenciais nem dados privados em logs, testes ou commits.

### 4. Testes e revisão

- Crie ou atualize testes para todo comportamento novo ou alterado. Prefira TDD para regras financeiras.
- Priorize testes determinísticos e isolados, incluindo casos de borda e regressões. Não enfraqueça testes para mascarar falhas.
- Execute as verificações previstas pelo projeto e os testes adicionais pertinentes. Não declare sucesso de verificações não executadas.
- Revise o próprio diff, incluindo arquivos novos, mudanças não relacionadas, regressões, segredos e consistência com os critérios de aceitação.
- Se uma verificação obrigatória falhar ou não puder ser executada, informe o motivo e o impacto; não declare a tarefa integralmente validada.

### 5. Git e documentação

- Trabalhe na branch atual. O usuário gerencia branches, revisa mudanças e realiza commits. Não crie branches, commits, pushes ou merges por iniciativa própria.
- Não descarte, sobrescreva ou reverta alterações preexistentes do usuário. Evite comandos destrutivos.
- Sugira mensagens no padrão Conventional Commits, em inglês (ex.: `feat: add purchase form`).
- Atualize o plano existente conforme o progresso real e a documentação operacional afetada. Se o plano ainda não existir, crie-o somente quando a tarefa autorizar seu planejamento.
- Não altere PRD ou arquitetura sem aprovação. Não modifique estas instruções para contornar restrições.

### 6. Definition of Done

Antes de reportar conclusão de uma implementação, confirme, quando aplicável:

- [ ] Escopo autorizado atendido e critérios de aceitação satisfeitos.
- [ ] Código consistente com a arquitetura e sem mudanças não relacionadas.
- [ ] Testes novos ou atualizados para comportamentos alterados.
- [ ] Verificações obrigatórias e testes adicionais pertinentes executados com sucesso.
- [ ] Nenhum segredo exposto e nenhuma regressão conhecida introduzida.
- [ ] Diff revisado e documentação operacional atualizada.
- [ ] Plano atualizado conforme o progresso real; limitações e pendências reportadas.

### 7. Relatório de entrega

Apresente em português, de forma estruturada e concisa: status (concluído, parcial ou bloqueado); alterações realizadas; principais arquivos; comandos e resultados dos testes (incluindo falhas e não executados); decisões técnicas e refatorações; limitações, pendências e validações manuais; sugestões fora do escopo, separadamente. Informe se aguarda autorização para avançar. Não confunda implementação com validação efetiva.

## Parte II — Instruções específicas do Previsto

### 8. Fontes de referência

| Documento | Responsabilidade |
|---|---|
| `docs/PRD.md` | Escopo, requisitos, regras financeiras e critérios de aceitação |
| `docs/ARCHITECTURE.md` | Stack, estrutura, dados, segurança, ambientes e testes |
| `docs/PLAN.md` | Ordem de execução, dependências e progresso (quando criado) |
| `README.md` | Instalação, execução e operação |

O plano não autoriza mudanças nas especificações nem execução automática de tarefas futuras. Leia as pendências registradas nos documentos e esclareça as que afetarem a tarefa antes de implementá-la.

### 9. Convenções do projeto

- Use a stack aprovada na arquitetura: React, TypeScript, Vite, Tailwind, shadcn/ui, Recharts, React Router, React Hook Form, Zod, date-fns, TanStack Query e Supabase/PostgreSQL; Vitest, Testing Library e Playwright para testes; ESLint e Prettier para qualidade.
- Use pnpm e preserve o lockfile. Não introduza backend dedicado, novas dependências ou abstrações arquiteturais não aprovadas.
- Organize por funcionalidades em `src/features/`; mantenha regras financeiras puras em `src/domain/`, independentes de React e Supabase. Reutilize agregadores e componentes existentes.
- Código, identificadores e comentários em inglês; documentação e interface em português do Brasil. Formate valores em BRL e datas conforme o PRD.
- Represente dinheiro em centavos inteiros; preserve a soma exata das parcelas e distribua resíduos conforme o PRD. Trate datas civis, recorrências, vigências e limites deterministicamente; use relógio injetável nos testes.
- Calcule projeções sob demanda; justifique persistência adicional para preservação histórica antes de implementá-la. Não materialize recorrências indefinidas.
- Preserve histórico conforme as regras de vigência e as exceções de edição/exclusão aprovadas. Nunca trate compromissos previstos como pagamentos realizados.
- Não implemente funcionalidades fora do MVP sem aprovação.

### 10. Segurança e ambientes

- Supabase Auth com conta única e cadastro público desabilitado. RLS e integridade referencial obrigatórias; teste acesso anônimo e cruzado. Proteção de rotas não substitui autorização no banco.
- Use somente credenciais públicas apropriadas no frontend. Nunca exponha chaves administrativas, senhas, dumps ou dados financeiros reais em código, logs, testes ou Git.
- Desenvolva e teste com Supabase local e dados fictícios. Não use produção como ambiente de teste.
- Versione migrations SQL e tipos gerados. Teste migrations e restrições localmente. Migrations de produção são manuais e controladas pelo usuário; não execute reset remoto.
- Produção na Vercel a partir de `main`, sem previews remotos. CI via GitHub Actions. Não altere infraestrutura, publique versões ou contrate serviços sem autorização. Backups externos semanais com retenção de 12 cópias; mecanismo e armazenamento ainda serão definidos na configuração.

### 11. Verificações do Previsto

- `pnpm check`: lint, formatação, typecheck, testes unitários/de componentes e build; obrigatório para tarefas de implementação quando disponível.
- `pnpm test:db`: obrigatório quando houver alterações em migrations, restrições, funções SQL, integridade ou RLS.
- `pnpm test:e2e`: execute para fluxos críticos afetados, conforme arquitetura.
- Use `pnpm db:start`, `pnpm db:stop`, `pnpm db:reset` e `pnpm db:types` somente no contexto local apropriado; confirme o alvo antes de qualquer reset e preserve dados locais do usuário.
- Consulte a arquitetura para a lista completa de comandos. Durante o bootstrap, reporte comandos ainda inexistentes e valide o que estiver disponível; não simule resultados.
