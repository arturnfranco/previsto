# Previsto --- Product Requirements Document (PRD)

**Versão:** 1.1 --- consolidado após validação arquitetural\
**Data:** 26/11/2026\
**Escopo:** MVP de uso pessoal

**Revisão aprovada durante o M3.** O cartão usa o dia de vencimento e a antecedência do fechamento. O mês de pagamento previsto da primeira parcela é confirmado pelo usuário.

## 1. Visão e objetivos

O Previsto é uma aplicação web privada para acompanhar compras parceladas e assinaturas cobradas em cartões de crédito. Seus objetivos, com igual prioridade, são substituir a planilha atual, centralizar compromissos e oferecer previsibilidade financeira.

O produto não representa a fatura integral do cartão nem confirma pagamentos realizados. Os valores são previsões baseadas nos registros manuais do usuário.

## 2. Público e plataforma

Um único usuário inicialmente. Uso prioritário no computador e secundário no celular, com interface responsiva, conexão à internet e sincronização entre dispositivos. Idioma português brasileiro, moeda BRL e datas em formato brasileiro.

## 3. Escopo e navegação

Cinco módulos: Dashboard, Parceladas, Assinaturas, Cartões e Configurações. A autenticação precede o acesso aos módulos. Menu lateral no desktop, adaptado ao celular. Estética SaaS moderna, com cards e gráficos discretos. Formulários em modais ou painéis laterais. Não haverá páginas individuais de detalhamento.

## 4. Requisitos funcionais

### 4.1 Autenticação

-   **RF-001:** Login com e-mail e senha de conta única criada administrativamente; cadastro público desabilitado.
-   **RF-002:** Persistir sessão válida, permitir logout e proteger rotas e dados contra acesso não autorizado.
-   **RF-003:** Não oferecer interface de cadastro, recuperação de senha, perfil, gestão de usuários ou permissões. Administração da conta pela infraestrutura.

### 4.2 Cartões

-   **RF-004:** Cadastrar, consultar e editar cartões com nome, instituição financeira, dia nominal de vencimento, quantidade de dias corridos de antecedência do fechamento e cor de identificação.
-   **RF-005:** Desativar cartões, preservando histórico e compromissos existentes. Excluir definitivamente apenas cartões sem registros vinculados.
-   **RF-006:** Alterar o dia de vencimento e a antecedência do fechamento com data de vigência informada pelo usuário, preservando vencimentos históricos.
-   **RF-007:** Oferecer pesquisa, filtros e ordenação na listagem.

### 4.3 Compras parceladas

-   **RF-008:** Cadastrar compras com descrição, cartão, categoria obrigatória, quantidade de parcelas, valor e informações de calendário; observações opcionais.
-   **RF-009:** Permitir informar valor total ou valor individual da parcela, calculando o outro valor.
-   **RF-010:** No cadastro pela data original, exigir a indicação do mês/ano de pagamento previsto da primeira parcela. O calendário pode sugerir o mês. A confirmação ou o ajuste manual do usuário determina o mês salvo.
-   **RF-011:** Permitir cadastro de compras antigas pelo número da parcela de referência e seu mês/ano de vencimento, inferindo o primeiro mês. Nesta modalidade a data original é opcional.
-   **RF-012:** Editar compras e recalcular todo o cronograma, inclusive meses anteriores.
-   **RF-013:** Excluir compras definitivamente mediante confirmação, inclusive compras canceladas ou estornadas.
-   **RF-014:** Preservar compras concluídas normalmente. Listar compras futuras, em andamento e concluídas, com pesquisa, filtros e ordenação.
-   **RF-015:** Apresentar na listagem informações suficientes para acompanhar valor, quantidade de parcelas, parcela de referência, vencimentos, progresso e saldo restante, sem tela individual.

### 4.4 Assinaturas

-   **RF-016:** Cadastrar assinatura com nome, valor por cobrança, cartão, periodicidade mensal ou anual, dia da cobrança derivado da data de início, data de início, categoria obrigatória e observações opcionais.
-   **RF-017:** Projetar cobranças recorrentes por prazo indeterminado, até cancelamento manual.
-   **RF-018:** Alterar valor e cartão com data de vigência atual ou futura, preservando versões anteriores.
-   **RF-019:** Cancelar com data de encerramento retroativa, atual ou futura, preservando cobranças anteriores à data de encerramento.
-   **RF-020:** Excluir definitivamente mediante confirmação. Não implementar reativação; nova contratação exige novo registro.
-   **RF-021:** Listar assinaturas ativas e encerradas, com pesquisa, filtros e ordenação, exibindo informações suficientes para acompanhamento sem tela individual.

### 4.5 Dashboard

-   **RF-022:** Selecionar mês e ano, com mês atual por padrão.
-   **RF-023:** Exibir cinco indicadores: total comprometido no mês, parcelas do mês, assinaturas do mês, saldo total de parcelas futuras e redução decorrente de compras que terminam no mês.
-   **RF-024:** Exibir gráfico de barras empilhadas separando parcelas e assinaturas, acompanhado de tabela mensal detalhada, abrangendo o mês selecionado e os 11 seguintes.
-   **RF-025:** Exibir listas de parcelas e assinaturas previstas no mês, compras com última parcela no mês, comprometimento por cartão e distribuição por categoria.
-   **RF-026:** Comparar parcelas, assinaturas e total com o mês anterior, em reais e percentual.
-   **RF-027:** Filtrar por mês/ano, cartão e categoria compartilhada, aplicando os filtros consistentemente aos indicadores, gráficos e detalhamentos.

### 4.6 Configurações

-   **RF-028:** Gerenciar catálogo único de categorias, compartilhado por compras e assinaturas: criar, editar, desativar e excluir quando não houver registros vinculados.
-   **RF-029:** Permitir criar categorias diretamente nos formulários de cadastro.
-   **RF-030:** Disponibilizar temas claro, escuro e automático (preferência do sistema), com alteração manual.
-   **RF-031:** Iniciar sem compromissos ou cartões fictícios, com orientações para os primeiros cadastros e categorias iniciais disponíveis.

Categorias iniciais aprovadas: Alimentação; Casa e decoração; Educação; Eletrônicos e tecnologia; Saúde e bem-estar; Vestuário e acessórios; Transporte; Viagens; Lazer e entretenimento; Serviços digitais e softwares; Outros.

## 5. Regras de negócio

### 5.1 Calendário e valores

-   **RN-001:** Agrupar compromissos pelo mês de vencimento previsto da fatura, não pela data original da compra ou cobrança.
-   **RN-002:** Uma cobrança anterior ao fechamento pertence à fatura que está fechando; no dia do fechamento ou depois, pertence ao ciclo seguinte. Cada fatura vence no dia nominal do respectivo mês, ajustado pela RN-003. O fechamento ocorre a quantidade configurada de dias corridos antes desse vencimento. Nas compras, o mês de pagamento previsto confirmado pelo usuário prevalece sobre a sugestão.
-   **RN-003:** Dias inexistentes são ajustados ao último dia válido do mês, sem alterar o dia nominal dos meses seguintes. Considerar anos bissextos e transições de ano. Não ajustar por feriados ou finais de semana.
-   **RN-004:** Trabalhar com precisão de centavos. Para valor total T em centavos e N parcelas, calcular quociente inteiro q e resto r; as primeiras r parcelas valem q+1 centavos, as demais q. A soma deve ser T. Quando informado o valor individual, o total é o valor multiplicado por N.
-   **RN-005:** Cada compra gera uma parcela por mês consecutivo, começando no mês da primeira parcela. Se cadastrada pela parcela k no mês M, o primeiro mês é M menos (k−1) meses.
-   **RN-006:** Mudanças de calendário dos cartões afetam somente vencimentos futuros, a partir da vigência informada, preservando os anteriores. A edição explícita de uma compra, diferentemente da mudança de calendário, recalcula seu cronograma completo.
-   **RN-007:** Cartões desativados não recebem novos compromissos, mas continuam gerando cobranças existentes.

### 5.2 Assinaturas

-   **RN-008:** Data de início representa a primeira cobrança e ancora as renovações anuais. Recorrência mensal gera uma cobrança por mês; anual, uma por ano. A cobrança anual é integralmente contabilizada na fatura correspondente, sem diluição.
-   **RN-009:** Alterações de valor ou cartão aplicam-se às cobranças a partir da data de vigência atual ou futura. Preservar condições anteriores.
-   **RN-010:** A data de cancelamento é o primeiro dia sem novas cobranças. Cobranças anteriores permanecem nas faturas correspondentes, mesmo quando vencem depois do cancelamento.
-   **RN-011:** Nova contratação de assinatura cancelada constitui novo registro.

### 5.3 Indicadores

-   **RN-012:** Total comprometido = parcelas previstas + assinaturas previstas no mês selecionado.
-   **RN-013:** Saldo de parcelas futuras = soma das parcelas dos meses posteriores ao selecionado, sem limite de 12 meses.
-   **RN-014:** Redução decorrente de finalizações = soma das últimas parcelas que vencem no mês selecionado. Não equivale necessariamente à variação total do mês seguinte.
-   **RN-015:** Projeção de 12 meses inclui mês selecionado e 11 seguintes. Tabela e gráfico devem concordar.
-   **RN-016:** Comparação mensal utiliza o mês imediatamente anterior ao selecionado e os mesmos filtros; diferença absoluta = valor atual menos anterior; diferença percentual = diferença absoluta dividida pelo valor anterior, quando não zero.

### 5.4 Integridade e histórico

-   **RN-017:** Categoria obrigatória e compartilhada entre tipos de compromisso. Categorias vinculadas não podem ser excluídas.
-   **RN-018:** Toda exclusão definitiva exige confirmação. Excluir uma compra remove suas parcelas históricas e futuras. Excluir uma assinatura remove seu registro e cobranças correspondentes; cancelamento é a alternativa que preserva o histórico.
-   **RN-019:** Não inferir pagamento efetivo a partir de vencimentos. Usar termos como previsto, vencimento anterior e parcelas restantes.
-   **RN-020:** Não armazenar número de cartão, CVV ou credenciais bancárias.

## 6. Requisitos não funcionais

-   **RNF-001:** Interface responsiva, adequada a desktop e celular.
-   **RNF-002:** Persistência em nuvem e sincronização entre dispositivos autenticados; sem modo offline.
-   **RNF-003:** Nenhuma informação financeira acessível sem autenticação válida; proteção também no backend e banco de dados, não apenas na interface.
-   **RNF-004:** Estados de carregamento, erro, sucesso e ausência de dados; validação de entradas e mensagens compreensíveis.
-   **RNF-005:** Precisão monetária e consistência de projeções, filtros e histórico.
-   **RNF-006:** Backups sob responsabilidade da infraestrutura, sem interface de backup no MVP. Estratégia operacional será definida na arquitetura.

## 7. Fluxos principais

1.  Primeiro acesso: autenticar, visualizar estado vazio, cadastrar cartão e registrar primeiro compromisso.
2.  Compra nova: escolher cartão e categoria, informar valores e quantidade, conferir mês sugerido e ajustar se necessário, salvar e atualizar projeções.
3.  Compra antiga: informar parcela de referência e mês de vencimento ou primeira parcela e data original; conferir valores e salvar.
4.  Assinatura: informar dados, periodicidade e primeira cobrança; salvar; alterações posteriores de preço ou cartão têm vigência; cancelamento interrompe novas cobranças.
5.  Consulta: selecionar mês e filtros no dashboard, consultar indicadores, gráfico, tabela e listas; acessar módulos para editar registros.

## 8. Critérios de aceitação

  ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  ID                      Cenário                                                     Resultado esperado
  ----------------------- ----------------------------------------------------------- ------------------------------------------------------------------------------------------------------------
  CA-001                  Acesso sem sessão válida                                    Dados privados inacessíveis; login necessário.

  CA-002                  Login e acesso em outro dispositivo                         Mesmos registros persistidos; logout encerra acesso local.

  CA-003                  Primeiro acesso                                             Sem cartões ou compromissos fictícios; orientações e categorias iniciais disponíveis.

  CA-004                  Compra de R\$ 100 em 3 parcelas                             R\$ 33,34 + R\$ 33,33 + R\$ 33,33.

  CA-005                  Compra informada como 6 × R\$ 200                           Total de R\$ 1.200 e seis cobranças mensais.

  CA-006                  Compra antiga: parcela 6/10 em novembro de 2026             Primeira parcela em junho de 2026 e última em março de 2027; data original pode ficar vazia.

  CA-007                  Vence dia 10 e fecha 7 dias antes; compra em 20/11 ou 01/12/2026   Sugerir dezembro/2026; o usuário confirma ou ajusta o mês de pagamento previsto.

  CA-008                  Mesmo cartão; compra em 03/12 ou 05/12/2026   Sugerir janeiro/2027; o usuário confirma ou ajusta o mês de pagamento previsto.

  CA-009                  Cobrança mensal no dia 31                                   Fevereiro de 2027 usa dia 28; março volta ao dia 31.

  CA-010                  Alteração de calendário                                     Vencimentos históricos preservados; futuros seguem vigência.

  CA-011                  Edição de valor ou quantidade de compra                     Cronograma completo recalculado; indicadores atualizados.

  CA-012                  Compra concluída normalmente                                Histórico permanece consultável.

  CA-013                  Exclusão confirmada de compra                               Registro e parcelas desaparecem das consultas.

  CA-014                  Assinatura anual de R\$ 600                                 Uma cobrança integral por ciclo anual, no mês da fatura correspondente.

  CA-015                  Alteração de preço ou cartão de assinatura                  Cobranças anteriores mantêm condições antigas; novas seguem vigência.

  CA-016                  Cancelamento de assinatura                                  Nenhuma cobrança nova a partir da data de cancelamento; anteriores preservadas.

  CA-017                  Exclusão confirmada de assinatura                           Registro e cobranças correspondentes removidos.

  CA-018                  Desativação de cartão                                       Não permite novos vínculos; compromissos existentes continuam.

  CA-019                  Exclusão de cartão ou categoria vinculada                   Operação impedida.

  CA-020                  Cadastro sem categoria                                      Operação rejeitada com mensagem de validação.

  CA-021                  Dashboard em novembro de 2026                               Projeção de novembro de 2026 a outubro de 2027; saldo futuro inclui parcelas posteriores a esse horizonte.

  CA-022                  Filtro por cartão ou categoria                              Indicadores, gráfico, tabela e listas consistentes com o filtro.

  CA-023                  Última parcela de R\$ 180 e outra de R\$ 120 no mês         Redução decorrente de finalizações de R\$ 300.

  CA-024                  Total anterior R\$ 100 e atual R\$ 120                      Diferença de R\$ 20 e +20%; cálculo também separado por tipo.

  CA-025                  Uso no celular e alternância de tema                        Navegação e formulários utilizáveis; temas claro, escuro e automático disponíveis.

  CA-026                  Listagens e categorias                                      Pesquisa, filtros, ordenação e gerenciamento conforme requisitos.
  ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## 9. Fora do escopo

Compras à vista; controle de pagamentos efetivos; antecipação de parcelas; controle detalhado de estornos; limites de cartão; integração bancária, Open Finance e pagamentos; importação e exportação; interface de backup/restauração; notificações; matriz de compromissos; telas individuais de detalhamento; reativação de assinaturas; períodos gratuitos; prazo de encerramento automático no cadastro; recorrências diferentes de mensal e anual; cadastro público, gestão de usuários, perfis, login social e MFA; aplicativo nativo; modo offline; Personal Hub.

## 10. Evolução e decisões pendentes

Não há roadmap funcional futuro aprovado. O objetivo é resolver o problema atual. A arquitetura deve evitar complexidade antecipada.

As decisões de borda aprovadas durante a arquitetura complementam os requisitos anteriores:

- **RN-021:** Alterações de calendário têm vigência atual ou futura, nunca retroativa. A antecedência do fechamento é um número inteiro positivo de dias corridos. Para parcelas existentes, preservar o mês de referência e atualizar o dia dos vencimentos futuros conforme a vigência. Para assinaturas, utilizar o calendário vigente na data da cobrança, preservando cobranças anteriores.
- **RN-022:** Derivar o dia nominal da primeira cobrança da assinatura; nas anuais, também o mês. Aplicar RN-003 em meses curtos e anos não bissextos.
- **RN-023:** Na comparação percentual, se anterior = 0 e atual > 0, mostrar um traço; se ambos = 0, mostrar 0%.
- **RN-024:** Categorias desativadas impedem novos vínculos, preservando os existentes e consultas históricas.
- **RN-025:** Valores positivos até R$ 999.999,99 por compromisso; compras de 2 a 120 parcelas, nenhuma de valor zero. Nomes e descrições até 120 caracteres; observações até 1.000 caracteres.
- **RN-026:** Status da compra pelo mês atual: futura antes da primeira parcela, em andamento da primeira à última inclusive, concluída após a última. Progresso representa parcelas previstas até o mês atual, não pagamentos.
- **RN-027:** Ao editar data ou cartão da compra, sugerir novamente o primeiro mês, permitindo confirmação ou ajuste manual. Recalcular todo o cronograma após confirmação.
- **RNF-007:** Backup externo semanal, retenção dos últimos 12 backups; armazenamento definido na configuração da infraestrutura.

### Critérios adicionais de aceitação

| ID | Cenário | Resultado esperado |
|---|---|---|
| CA-027 | Calendário com vigência passada ou antecedência de fechamento zero, negativa ou fracionária | Rejeitar. |
| CA-028 | Mudança de vencimento de 10 para 20 com vigência em 01/02/2027 | Janeiro permanece dia 10; parcelas de fevereiro em diante vencem dia 20, mantendo os meses. |
| CA-029 | Assinatura anual iniciada em 29/02 | Renovação em fevereiro, dia 28 em ano não bissexto e 29 em ano bissexto. |
| CA-030 | Comparação com anterior zero | Traço se atual positivo; 0% se ambos zero. |
| CA-031 | Categoria desativada | Histórico preservado; novo vínculo rejeitado. |
| CA-032 | Valores ou quantidades fora dos limites | Rejeitar, inclusive total calculado acima do limite ou parcela zero. |
| CA-033 | Mês atual antes, durante ou após cronograma | Status futura, em andamento ou concluída, respectivamente. |
| CA-034 | Alteração de data/cartão de compra | Nova sugestão de primeiro mês, confirmação ou ajuste, recálculo completo. |

### Pontos residuais de implementação

No mês da vigência, preservar o vencimento anterior quando ele ou o novo vencimento cair antes da data de vigência. Por exemplo, mudar do dia 20 para o dia 10 em 15/05 mantém 20/05 e aplica 10/06. No cadastro do cartão, indicar desde quando o calendário é conhecido. Antes dessa data, usar o mês confirmado quando houver e sinalizar que falta histórico para determinar o dia exato. Recusar alterações com a mesma data de vigência e preservar as demais já agendadas. Usar o fuso America/Recife como referência da data e do mês atuais. A edição de compra antiga sem data original também exige preservar a referência manual quando não houver dados suficientes para sugerir novo mês. Não inventar data original.

## 11. Documentos relacionados

-   `ARCHITECTURE.md`: stack, modelo de dados, segurança, infraestrutura e estratégia de testes.
-   `AGENTS.md`: instruções persistentes de desenvolvimento.
-   `README.md`: visão geral, configuração e execução.
-   `PLAN.md`: plano incremental de implementação, a elaborar após validação das especificações.

Este PRD descreve o comportamento do produto, não prescreve a implementação técnica. Mudanças de escopo devem ser aprovadas pelo proprietário.
