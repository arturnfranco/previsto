# Plano de implementação do Previsto

**Situação em 26/11/2026.** Plano revisado com base no PRD v1.1 aprovado, presente no commit `f61e601` e citado na arquitetura. Plano aprovado pelo proprietário. M1 a M7 concluídos com validação local registrada abaixo. M8 aguarda autorização.

**Referências.** O comportamento e os identificadores RF, RN, RNF e CA vêm do [PRD](PRD.md), as decisões técnicas da [arquitetura](ARCHITECTURE.md), o fluxo de trabalho do [AGENTS.md](../AGENTS.md) e a operação do [README](../README.md). Os intervalos de identificadores abaixo são inclusivos.

## Parecer técnico

A arquitetura é viável para o MVP de uma conta com entrada manual. O PostgreSQL guarda compromissos e versões, a sessão identifica o proprietário e a RLS controla o acesso. O domínio TypeScript pode calcular parcelas finitas e gerar recorrências apenas para os vencimentos consultados. Isso permite que gráfico, tabela e indicadores usem as mesmas ocorrências. O tema pode ficar no dispositivo. Os dados financeiros persistem no banco.

A principal condição de viabilidade é conseguir reproduzir um vencimento antigo a partir das informações disponíveis. Uma compra cadastrada pela parcela 6/10 determina o primeiro **mês**, mas não informa qual era o **dia** de vencimento naquele mês. Outro caso é uma mudança de calendário no meio do ciclo. As decisões aprovadas no M3 definem a transição e sinalizam quando falta histórico para calcular o vencimento. Se o histórico versionado se mostrar insuficiente em um caso aprovado, apresentar esse caso, o dado mínimo a preservar e o impacto da migration antes de propor persistência adicional.

Os documentos concordam sobre escopo, stack, privacidade, cálculo sob demanda e operação. O README descreve a estrutura futura e distingue o preview local da publicação remota. O fluxo com branches e PRs da arquitetura é compatível com o usuário gerenciar Git. O PRD v1.1 e a arquitetura concordam sobre as regras financeiras consolidadas na seção 10 do PRD. O modelo de calendário aprovado no M3 está registrado no PRD e na arquitetura. Compatibilidade das versões de ferramentas, resultados dos testes e restauração de backup dependem de execução posterior.

## Decisões em aberto

Os identificadores do diagnóstico inicial foram preservados. D01 foi encerrada pela confirmação da versão. D02 foi encerrada quando o proprietário aprovou calcular o fechamento por antecedência em dias corridos em relação ao vencimento. D03 a D05 e D09 foram decididas no M3. D06, D07, D08, D10 e D11 foram resolvidas pelo PRD v1.1 e seus resultados estão nos critérios dos marcos. Para as questões abaixo, registrar a decisão e um exemplo quando a tarefa correspondente for autorizada. Elas não bloqueiam a preparação do ambiente local.

| ID  | Evidência e questão a resolver                                                                                                                                                                                                            | Quando é necessária                                         |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| D12 | RNF-007 e arquitetura §9 fixam backup externo semanal e retenção dos últimos 12 backups bem-sucedidos. Definir armazenamento, executor, gestão das credenciais e recuperação de Auth. Verificar os limites dos planos no provisionamento. | M8, antes de provisionar ou confiar dados reais ao serviço. |

Os seis conjuntos de dados da arquitetura §5 são o modelo lógico **proposto**. Revisar os campos, relacionamentos e restrições do trecho correspondente antes da primeira migration de cada funcionalidade. A aprovação de um marco técnico não resolve por si só as decisões de produto.

## Estratégia e sequência

Construir primeiro o ambiente local e o acesso privado. Entregar depois cada cadastro com persistência, regra de domínio, interface e testes. A sequência proposta é M1 → M2 → M3 → (M4, M5) → M6 → M7 → M8. Compras e assinaturas dependem dos mesmos cartões e categorias. Implementar a conversão de valores em centavos no primeiro desses dois marcos autorizado e reutilizá-la no segundo. O dashboard depende dos dois para conferir previsões com dados de ambas as origens. Reservar as operações de produção para M8. Ao encerrar cada marco, revisar o diff, registrar os resultados dos testes e aguardar autorização para avançar.

### M1 · Ambiente local e verificações básicas

**Entrada:** autorização para o bootstrap. **Referências:** arquitetura §§2–4, 8, 10–11 e README, desenvolvimento local.

- [x] Conferir Node, pnpm, Supabase CLI e runtime de containers no ambiente local. Selecionar versões compatíveis, fixar Node e pnpm e versionar o lockfile. Configurar React, Vite, TypeScript estrito e as ferramentas aprovadas conforme o uso.
- [x] Preparar comandos de desenvolvimento, qualidade, testes unitários/componentes e build, configuração local do Supabase, arquivos ignorados e `.env.example` com placeholders. Introduzir os comandos de banco e E2E junto aos primeiros cenários executáveis.
- [x] Preparar CI com instalação por lockfile congelado e verificações disponíveis. Documentar no README futuro apenas procedimentos verificados e registrar os comandos ainda pendentes.

**Saída verificável.** A partir da configuração documentada, iniciar o frontend e o Supabase local, executar `pnpm check` e abrir o build com `pnpm preview`. Conferir que configuração privada fica fora do repositório e que o CI usa ambiente isolado. Registrar separadamente execução local e execução efetiva no GitHub.

**Evidências do M1 em 26/11/2026.** Node 22.23.4, pnpm 11.15.1 e Docker 28.1.1 conferidos. React 19.3.1, TypeScript 6.0.3, Vite 8.3.0, Tailwind 4.3.5, Vitest 5.1.2 e Supabase CLI 3.4.0 fixados no projeto. TypeScript foi selecionado dentro da faixa suportada pelo lint. Vite foi fixado numa versão anterior para respeitar a idade mínima de publicação verificada pelo pnpm. O lockfile foi regenerado sem exceções a essa política.

- `pnpm install --frozen-lockfile` passou.
- `pnpm check` passou, incluindo um teste de componente e o build.
- Desenvolvimento e preview serviram HTML, JavaScript e CSS por HTTP local. A renderização foi coberta pelo teste de componente. A inspeção visual em navegador permanece pendente.
- `pnpm db:start` e `pnpm exec supabase status` passaram. O endpoint local `/auth/v1/health` respondeu com sucesso. O download inicial teve limites de requisições e foi recuperado pelo CLI. `pnpm db:stop` passou e preservou os dados locais.
- O workflow de GitHub Actions foi preparado. A execução remota depende do envio pelo proprietário e permanece pendente.
- `test:db`, `test:e2e`, `db:reset` e `db:types` aguardam os primeiros cenários e migrations, conforme a tarefa M1. Nenhuma regra financeira, tabela de produto ou autenticação da interface foi implementada neste marco.
- Revisão do diff e arquivos novos realizada. Configuração local, dependências instaladas e artefatos de build estão ignorados. PRD, arquitetura e AGENTS.md foram preservados.

### M2 · Sessão, navegação privada e tema

**Entrada:** M1. **Cobertura:** RF-001 a RF-003, RF-030, RNF-001 a RNF-004, CA-001, CA-002 e CA-025. As verificações com registros persistidos continuam em M3 e M7.

- [x] Configurar Auth local com cadastro público desabilitado, criar conta fictícia administrativamente e configurar o cliente com URL e chave pública. Implementar login, persistência/renovação da sessão e logout.
- [x] Proteger as cinco rotas antes de renderizar dados privados. Limpar cache financeiro ao sair e ao perder a sessão. Oferecer navegação lateral adaptada ao celular e temas claro, escuro e automático.
- [x] Cobrir sessão ausente, inválida e válida, recarga em rota interna, falha de login, logout e navegação responsiva. Verificar pelo serviço local que o cadastro público está desabilitado.

**Saída verificável.** Playwright confirma que a rota privada exige login, a sessão válida sobrevive à recarga e sair encerra o acesso local. Testing Library cobre estados de autenticação e alternância de tema. A autorização das tabelas é demonstrada a partir de M3.

**Validação local.** `pnpm check` e `pnpm test:e2e` com Chromium, Supabase local e conta fictícia temporária. Cobertos login, recarga direta, proteção dos módulos, logout, navegação desktop/celular e temas. O workflow inclui E2E e aguarda execução no GitHub. A sincronização de registros e a RLS serão verificadas quando existirem tabelas de produto.

### M3 · Cartões, calendários e categorias

**Entrada:** M2 e regras de calendário aprovadas. **Cobertura:** RF-004 a RF-007, RF-028, RF-031, RN-001 a RN-003, RN-006, RN-007, RN-017, RN-018, RN-020, RN-021, RN-024, RN-025, CA-003, CA-007 a CA-010, CA-018, CA-019, CA-026 a CA-028 e CA-031. M4 e M5 completam os cenários que exigem vínculos reais.

- [x] Criar migrations de cartões, calendários e categorias. Usar datas civis, FKs com proprietário, unicidade de vigência, índices e políticas RLS de leitura e escrita com verificação do proprietário. Criar cartão e calendário inicial na mesma transação. Versionar tipos gerados.
- [x] Implementar em domínio puro o ajuste do dia nominal, seleção da vigência e associação entre fechamento e vencimento. Rejeitar alterações retroativas e antecedência zero, negativa ou fracionária tanto no formulário como no banco. Testar os dois lados do fechamento e a alteração de calendário com vigência no primeiro dia do mês (CA-028).
- [x] Entregar cadastro, listagem, pesquisa, filtros e ordenação de cartões, edição com vigência, desativação e exclusão confirmada. Distinguir o calendário próprio do cartão dos compromissos que impedem sua exclusão. Em Configurações, permitir criar, editar e desativar categorias e excluir as sem vínculos mediante confirmação. Reutilizar o cadastro de categoria nos formulários posteriores.
- [x] Provisionar uma vez as 11 categorias aprovadas no PRD §4.6 por proprietário, inclusive em nova execução do setup, preservando personalizações. A validação de vínculos será adicionada junto com as tabelas de compromissos em M4 e M5. Oferecer orientações de primeiro acesso, sem cartões ou compromissos fictícios.

**Saída verificável.** Para um cartão que vence no dia 10 e fecha 7 dias antes, compras de 20/11/2026 e 01/12/2026 sugerem dezembro. Compras de 03/12/2026 e 05/12/2026 sugerem janeiro. Na mudança de vencimento do dia 10 para o dia 20 com vigência em 01/02/2027, janeiro mantém o dia 10 e as parcelas a partir de fevereiro passam ao dia 20, cada uma no seu mês. Testes de banco verificam isolamento, transação inicial e integridade. Duas sessões locais da mesma conta consultam o mesmo cartão persistido.

**Validação local.** As migrations de cartões e categorias foram aplicadas ao Supabase local sem reset e os tipos foram regenerados. Passaram `pnpm check` com 11 testes, `pnpm test:db` com 24 verificações e `pnpm test:e2e` com 6 cenários. Testados o catálogo inicial, o isolamento entre contas, a atomicidade do cadastro, a vigência duplicada, a desativação e a leitura de cartão e categorias em duas sessões. A execução no GitHub segue pendente. As restrições de novos vínculos a registros inativos e de exclusão de registros vinculados dependem das tabelas de compras e assinaturas.

### M4 · Compras parceladas

**Entrada:** M3. **Cobertura:** RF-008 a RF-015, RF-029, RN-001 a RN-007, RN-017 a RN-019, RN-021, RN-024 a RN-027, CA-004 a CA-013, CA-018 a CA-020, CA-026, CA-028 e CA-031 a CA-034.

- [x] Implementar por TDD conversão em centavos, total por parcela individual, distribuição exata do resto, validação do total positivo até R$ 999.999,99 por compromisso (inclusive quando calculado por multiplicação), de 2 a 120 parcelas e de pelo menos um centavo por parcela. Testar a inferência do primeiro mês pela parcela de referência. Validar a referência entre a primeira e a última parcela.
- [x] Criar migration de compras com mês inicial confirmado, data original opcional na modalidade antiga, categoria obrigatória e referências do mesmo proprietário. Validar no banco vínculos ativos novos e restrições de exclusão. Regenerar tipos.
- [x] Entregar os dois modos de cadastro, indicação obrigatória do mês de pagamento previsto da primeira parcela para compras novas, sugestão ajustável, categoria criada no formulário, exclusão confirmada e edição com recálculo integral. Ao alterar data ou cartão, sugerir novamente o primeiro mês e aceitar confirmação ou ajuste. Para compra antiga sem data original, manter a referência manual quando faltarem dados para uma sugestão. Listar compras futuras, em andamento e concluídas, com pesquisa, filtros, ordenação, vencimentos, progresso e saldo.

**Saída verificável.** R$ 100 em três resulta em R$ 33,34, R$ 33,33 e R$ 33,33. Seis parcelas de R$ 200 somam R$ 1.200. A parcela 6/10 em novembro/2026 produz junho/2026 a março/2027, inclusive sem data de compra. Com relógio fixo, nessa compra o status é futura em maio/2026, em andamento de junho/2026 a março/2027 inclusive e concluída em abril/2027. Em novembro/2026 o progresso indica seis parcelas previstas. Verificar recálculo histórico ao editar, conservação ao concluir, remoção ao excluir e conservação dos meses confirmados ao mudar o calendário. Revalidar o efeito nos indicadores em M6.

**Validação local.** Migration aplicada ao Supabase local sem reset e tipos regenerados. Passaram `pnpm check` com 15 testes, `pnpm test:db` com 39 verificações e `pnpm test:e2e` com 8 cenários. A suíte de navegador cobre o mês manual preservado, o recálculo após edição, compra antiga com dia de vencimento desconhecido e confirmação de exclusão. Cartões e categorias vinculados a compras ficam protegidos no banco. A atualização dos indicadores será validada no M6. A execução no GitHub segue pendente.

### M5 · Assinaturas mensais e versões

**Entrada:** M3. **Cobertura:** RF-016 a RF-021, RF-029, RN-001 a RN-003, RN-007 a RN-011, RN-017 a RN-019, RN-021, RN-022, RN-024, RN-025, CA-009, CA-010, CA-014 a CA-020, CA-026, CA-029, CA-031 e CA-032.

- [x] Criar migrations e tipos de assinaturas e versões. Salvar assinatura e primeira versão atomicamente. Impedir referências cruzadas e exclusão de cartão usado apenas em versão histórica. Validar vigências e vínculos ativos na gravação.
- [x] Testar e implementar geração mensal limitada à consulta. Derivar o dia nominal da primeira cobrança. Aplicar valor e cartão vigentes na cobrança e, depois, o calendário desse cartão. Usar a data de encerramento como primeiro dia sem nova cobrança.
- [x] Entregar cadastro com criação de categoria, alteração de valor/cartão atual ou futura, cancelamento retroativo, atual ou futuro e exclusão confirmada. Listar ativas e encerradas com pesquisa, filtros e ordenação. Nova contratação cria outro registro.

**Saída verificável.** Uma assinatura mensal de R$ 60 gera uma cobrança de R$ 60 por mês. Com dia nominal 31, fevereiro usa o dia 28 em 2027 e o dia 29 em 2028. Março volta ao dia 31. Cobrança anterior ao cancelamento permanece mesmo com vencimento posterior. Exclusão remove também as versões. A consulta histórica mantém o cartão e o valor da cobrança original após troca de cartão.

**Validação local.** Migration aplicada ao Supabase local sem reset e tipos regenerados. `pnpm check` passou com 19 testes, `pnpm test:db` com 55 verificações e `pnpm test:e2e` com 9 cenários. A suíte cobre as versões de valor e cartão, a preservação de cobranças anteriores ao encerramento e a exclusão confirmada. A execução no GitHub segue pendente. A integração das cobranças nos indicadores por mês de vencimento será validada no M6.

### M6 · Dashboard e projeções

**Entrada:** M4 e M5. **Cobertura:** RF-022 a RF-027, RN-001, RN-012 a RN-016, RN-019, RN-023, RNF-004 e RNF-005, CA-011, CA-021 a CA-024 e CA-030.

- [x] Normalizar as ocorrências por vencimento, valor, origem, cartão e categoria. Incluir cobranças anteriores à janela que vencem dentro dela. Cobrir o mês anterior, o selecionado e os 11 seguintes. Calcular separadamente o saldo das parcelas de todos os meses posteriores ao selecionado.
- [x] Aplicar os filtros à ocorrência histórica antes de agregar. Usar os mesmos resultados para os cinco indicadores, barras empilhadas, tabela detalhada, listas, finalizações e distribuições por cartão e categoria. Invalidar as consultas afetadas após mutações.
- [x] Oferecer seleção de mês/ano com mês atual inicial e comparação por tipo e total usando os mesmos filtros no mês anterior. Apresentar BRL, datas brasileiras e linguagem de previsão em todos os módulos.

**Saída verificável.** Para novembro/2026, a tabela e o gráfico terminam em outubro/2027 e uma parcela em novembro/2027 entra no saldo futuro. Últimas parcelas de R$ 180 e R$ 120 resultam em redução de R$ 300. A comparação de R$ 100 para R$ 120 dá +R$ 20 e +20%. Com base zero, exibir um traço quando o atual for positivo e 0% quando ambos forem zero. Repetir os testes com filtros combinados, troca de cartão e edição/exclusão que altere o histórico. Conferir totais com valores esperados calculados à mão.

**Validação local.** `pnpm check` passou com 24 testes e `pnpm test:e2e` com 10 cenários em Chromium e Supabase local. Cobertos o horizonte de 12 meses, o saldo posterior à projeção, a comparação com base zero, a cobrança anterior à janela, os filtros históricos e o recálculo após alteração e exclusão de compras. A execução no GitHub segue pendente.

### M7 · Homologação integrada do MVP

**Entrada:** M1 a M6. **Cobertura:** os cinco fluxos do PRD §7, CA-001 a CA-034 e RNF-001 a RNF-005.

- [x] Reunir evidências por CA: teste de domínio, banco, componente ou E2E, conforme o comportamento. Completar os cenários cuja comprovação começou em outro marco, incluindo CA-002 com dados, CA-010 com compromissos e CA-011 com dashboard.
- [x] Executar Playwright com Supabase local para primeiro acesso → cartão → primeiro compromisso, compra antiga, assinatura, projeções após mutação e logout. Usar duas sessões da mesma conta para sincronização e contas distintas para isolamento. Conferir atualização após nova consulta e ausência de dados do usuário anterior no cache.
- [x] Validar desktop e celular, navegação por teclado e foco nos modais, formulários e filtros, estados vazio/carregando/erro/sucesso, tema automático e ausência de páginas individuais de detalhe. Revisar instruções de setup e execução com dados fictícios.

**Saída verificável.** `pnpm check`, `pnpm test:db` e `pnpm test:e2e` aprovados em ambiente isolado. CI executa instalação congelada, verificações, banco local e E2E sem segredos de produção. Registrar verificações manuais, falhas e correções; um cenário pendente permanece aberto.

**Homologação local.** A instalação com lockfile congelado e `pnpm check` passaram com 24 testes. Uma instância Supabase descartável aplicou as quatro migrations desde um banco novo. Nela, passaram 55 verificações SQL e 12 cenários Playwright em Chromium. Os cenários incluíram desktop, viewport de 390 px, teclado, troca de conta na mesma aba, cancelamento de confirmação e indisponibilidade de consulta simulada. Os formulários e confirmações usam painéis dentro da página. O foco inicial e o retorno ao acionador ao cancelar foram validados. Testes em dispositivo físico e consulta de resultados de CI no GitHub seguem pendentes. O workflow foi revisado e a consulta remota com `gh` exigiu autenticação.

#### Matriz de evidências de aceitação

| Critérios                              | Evidência                                                                                                                                                                                      | Comportamento verificado                                                                                                                     |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| CA-001                                 | [Sessão E2E](../tests/e2e/session.spec.ts), testes SQL de RLS                                                                                                                                  | Acesso sem sessão, token inválido, logout e acesso anônimo ao banco.                                                                         |
| CA-002, CA-003                         | [Homologação E2E](../tests/e2e/homologation.spec.ts)                                                                                                                                           | Primeiro acesso vazio, 11 categorias, primeiro cartão e compra em duas sessões. A troca de conta na mesma aba não exibe dados anteriores.    |
| CA-004, CA-005, CA-006                 | [Parcelas no domínio](../src/domain/purchases/installments.test.ts), [compras E2E](../tests/e2e/purchases.spec.ts)                                                                             | Distribuição do resto, valor individual e inferência a partir da parcela 6/10.                                                               |
| CA-007, CA-008                         | [Calendário no domínio](../src/domain/billing/cardCalendar.test.ts), [compras E2E](../tests/e2e/purchases.spec.ts)                                                                             | Sugestões antes, no dia e depois do fechamento, com ajuste manual no formulário.                                                             |
| CA-009, CA-014, CA-029                 | [Recorrência mensal no domínio](../src/domain/subscriptions/monthly.test.ts)                                                                                                                   | Uma cobrança por mês, ajuste em fevereiro comum e bissexto e retorno ao dia 31.                                                              |
| CA-010, CA-028                         | [Calendário no domínio](../src/domain/billing/cardCalendar.test.ts), [homologação E2E](../tests/e2e/homologation.spec.ts)                                                                      | Calendário alterado com compra existente. Dias históricos preservados e novo vencimento refletido no dashboard.                              |
| CA-011, CA-013                         | [Compras E2E](../tests/e2e/purchases.spec.ts), [dashboard E2E](../tests/e2e/dashboard.spec.ts)                                                                                                 | Edição do cronograma e recálculo dos totais após editar e excluir.                                                                           |
| CA-012, CA-033                         | [Parcelas no domínio](../src/domain/purchases/installments.test.ts), [homologação E2E](../tests/e2e/homologation.spec.ts)                                                                      | Três status por mês, com compra concluída e cronograma ainda consultáveis.                                                                   |
| CA-015, CA-016, CA-017                 | [Assinaturas E2E](../tests/e2e/subscriptions.spec.ts), [recorrência no domínio](../src/domain/subscriptions/monthly.test.ts), [assinaturas no banco](../supabase/tests/subscriptions.test.sql) | Versões de valor e cartão, limite do cancelamento, preservação da cobrança anterior e exclusão do histórico.                                 |
| CA-018, CA-019, CA-031                 | [Compras no banco](../supabase/tests/purchases.test.sql), [assinaturas no banco](../supabase/tests/subscriptions.test.sql), [sessão E2E](../tests/e2e/session.spec.ts)                         | Inativação preserva vínculos, impede novos e mantém a proteção de registros vinculados.                                                      |
| CA-020, CA-032                         | [Homologação E2E](../tests/e2e/homologation.spec.ts), [compras no banco](../supabase/tests/purchases.test.sql), [parcelas no domínio](../src/domain/purchases/installments.test.ts)            | Categoria obrigatória com foco e mensagem de validação, limites de valor e quantidade.                                                       |
| CA-021, CA-022, CA-023, CA-024, CA-030 | [Projeções no domínio](../src/domain/projections/dashboard.test.ts), [dashboard E2E](../tests/e2e/dashboard.spec.ts)                                                                           | Horizonte, saldo além da janela, filtros combinados, finalizações e comparação com base zero ou positiva.                                    |
| CA-025, CA-026                         | [Sessão E2E](../tests/e2e/session.spec.ts), [homologação E2E](../tests/e2e/homologation.spec.ts)                                                                                               | Desktop e tela móvel, tema, pesquisa, filtros, ordenação, gestão de categorias e cronograma na listagem.                                     |
| CA-027                                 | [Cartões no banco](../supabase/tests/cards.test.sql)                                                                                                                                           | Rejeição de vigência passada e antecedência zero. O contrato do RPC exige antecedência inteira e a restrição da coluna exige valor positivo. |
| CA-034                                 | [Compras E2E](../tests/e2e/purchases.spec.ts)                                                                                                                                                  | Nova sugestão ao editar a data, confirmação ou ajuste e recálculo do cronograma.                                                             |

### M8 · Configuração manual, publicação e recuperação

**Entrada:** M7 homologado, D12 resolvida e autorização específica do proprietário para ações de infraestrutura e produção. **Cobertura:** RNF-002, RNF-003, RNF-006, RNF-007 e arquitetura §§7–9. A responsabilidade por migrations remotas e publicação é do proprietário.

- [ ] Confirmar disponibilidade, limites e condições dos serviços no provisionamento. Definir URL, projeto Supabase de produção, conta única administrativa, cadastro público desabilitado, URLs de autenticação e conexão HTTPS. Aplicar o catálogo inicial aprovado separadamente dos dados fictícios locais.
- [ ] Configurar Vercel para produção a partir de `main`, fallback da SPA e previews remotos desabilitados. Disponibilizar ao frontend apenas URL e chave pública do Supabase. Conferir separação de ambientes e acesso às credenciais operacionais.
- [ ] Documentar sequência de release. O proprietário confere o alvo, testa migrations localmente e aplica as de produção antes do merge/publicação dependente, preservando compatibilidade com o frontend em uso. Dividir mudanças incompatíveis em etapas e fazer backup antes das destrutivas. Planejar recuperação de banco separadamente da reversão do frontend.
- [ ] Configurar backup externo semanal privado e criptografado. Definir cobertura de esquema, dados e recuperação de Auth, onde ficam as credenciais, como detectar falhas e como descartar cópias antigas. Reter os últimos 12 backups **bem-sucedidos**. Ensaiar restauração em ambiente isolado e registrar o resultado sem expor dados.
- [ ] Após publicação autorizada, o proprietário verifica login, rota interna acessada diretamente e fluxos essenciais. Registrar no README o procedimento operacional efetivamente validado.

**Saída verificável.** Produção acessível na URL aprovada, autenticação privada e navegação direta verificadas, primeiro backup bem-sucedido, política de retenção configurada e recuperação demonstrada em ambiente isolado. Distinguir política configurada de histórico de 12 execuções, que se forma com o uso.

## Testes, riscos e evidências de conclusão

| Onde verificar               | Risco e evidência esperada                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vitest, domínio puro         | Começar cada regra financeira pelos exemplos do PRD. Fixar relógio e datas civis. Exercitar resto em centavos, limites, fevereiro bissexto/comum, virada de ano, ajustes de vigência e ambos os lados do fechamento. Conferir soma das parcelas, invariância de meses confirmados e exclusão da cobrança exatamente na data de cancelamento.                                                                                                                                                                                                                     |
| PostgreSQL e Supabase locais | Por migration, executar `pnpm test:db` e versionar tipos de `pnpm db:types`. Testar leitura e mutações com anônimo, proprietário e segundo usuário fictício, inclusive `WITH CHECK`, FKs compostas e permissões de RPC quando usada. Testar os limites da RN-025 no formulário e no banco nos marcos M3 a M5 conforme o campo: até 120 caracteres em nomes e descrições, 1.000 em observações e R$ 999.999,99 por compromisso. Verificar falha parcial da versão inicial, concorrência na mesma vigência e bloqueio de exclusão de vínculos ativos e históricos. |
| Testing Library e Playwright | Testar entradas inválidas, confirmações, erro de gravação e atualização após sucesso. Verificar proteção de dados, pesquisa/filtros/ordenação, tema e sincronização com contextos independentes. Usar banco e fixtures locais isolados.                                                                                                                                                                                                                                                                                                                          |
| Completude das consultas     | Uma leitura truncada ou restrita às datas de cobrança visíveis pode subestimar saldo e histórico. Testar volume que atravesse um lote de leitura e vencimentos na borda da janela. Restringir geração de recorrências à janela necessária e conferir o saldo de compras além dela.                                                                                                                                                                                                                                                                               |
| Operação local e CI          | Usar `pnpm db:start` e `pnpm db:stop` no ambiente local. Validar migrations desde banco vazio. Antes de `pnpm db:reset`, confirmar que o alvo é local e descartável e preservar dados do usuário. Rodar `pnpm check` por implementação, `pnpm test:db` em mudança SQL/integridade/RLS e `pnpm test:e2e` nos fluxos críticos afetados.                                                                                                                                                                                                                            |

Em cada entrega, registrar aqui comandos executados, resultados e limitações. Revisar também arquivos novos, documentação operacional afetada e ausência de segredos. Os critérios transversais são os do AGENTS.md §6. Se uma verificação obrigatória estiver indisponível durante o bootstrap, registrar seu impacto antes de dar o marco como validado.

## Acompanhamento

| Estado                | Marco                     | Evidência                                                                            |
| --------------------- | ------------------------- | ------------------------------------------------------------------------------------ |
| Aprovado              | Planejamento              | Aprovação do proprietário registrada na conversa.                                    |
| Concluído             | M1 · Ambiente local       | Evidências locais registradas no marco acima. CI remoto e inspeção visual pendentes. |
| Concluído             | M2 · Sessão e navegação   | Testes de componente e Playwright locais.                                            |
| Concluído             | M3 · Cartões e categorias | Calendário, integridade e fluxos validados localmente.                               |
| Concluído             | M4 · Compras              | Cadastro, cronograma e regras de vínculo validados localmente.                       |
| Concluído             | M5 · Assinaturas mensais  | Cadastro, vigências e encerramento validados localmente.                             |
| Concluído             | M6 · Dashboard            | Projeções, filtros e atualizações validados localmente.                              |
| Homologado localmente | M7 · Homologação          | Suítes aprovadas em ambiente local. Execução no GitHub pendente.                     |
| Pendente              | M8 · Operação             | —                                                                                    |

As caixas em cada marco acompanham as tarefas. Ao concluir uma, marcar apenas o que foi efetivamente entregue. Atualizar o estado do marco e a referência à evidência após verificar seu critério de saída.
