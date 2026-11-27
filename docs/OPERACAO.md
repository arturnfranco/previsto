# Operação de produção

## Serviços e custos

O Previsto é de uso pessoal. A configuração proposta usa Vercel Hobby e Supabase Free, com subdomínio da Vercel. O Supabase Free oferece 500 MB de banco por projeto, pode pausar após uma semana de inatividade e exige backup próprio. Confirme as condições no momento da criação. [Vercel Hobby](https://vercel.com/docs/limits/fair-use-guidelines) · [Supabase Free](https://supabase.com/pricing) · [Backups no Supabase Free](https://supabase.com/kb/faqs/platform/free-plan-backups)

## Primeira publicação

1. Confirme que o CI do commit a publicar passou. O CI usa o Supabase local e contas fictícias. Prepare o projeto Supabase remoto com PostgreSQL 17 e anote a referência do projeto fora do Git para conferir o alvo da migration.
2. Em Auth, mantenha e-mail e senha habilitados e desabilite novos cadastros e login anônimo. Defina como Site URL a origem HTTPS de produção. Só adicione URLs de redirecionamento usadas pela aplicação.
3. Em uma cópia local do commit a publicar, o proprietário define `PROJECT_REF` com a referência de produção e revisa a saída de `pnpm exec supabase db push --remote="$PROJECT_REF" --dry-run`. Confirme separadamente a referência exibida e a lista de migrations. O proprietário aplica `pnpm exec supabase db push --remote="$PROJECT_REF"` somente após conferir o alvo. Se o banco já tiver dados, valide primeiro o backup e a compatibilidade com o frontend em uso. Consulte a [documentação de migrations do Supabase](https://supabase.com/docs/guides/deployment/database-migrations).
4. Crie a única conta pessoal pelo painel administrativo do Supabase. As migrations preparam as 11 categorias iniciais tanto para contas existentes quanto para uma nova conta. Confirme que a conta está ativa e o catálogo foi provisionado.
5. Na Vercel, importe o repositório somente após a migration e a configuração de Auth. Confira o preset Vite, Node.js 22.x e a branch de produção `main`. O [vercel.json](../vercel.json) fixa o build e o fallback de rotas diretas. A regra Git permite a publicação por `main`. Se o painel oferecer uma configuração adicional de previews, mantenha-a alinhada com essa regra. [Configuração Git](https://vercel.com/docs/project-configuration/git-configuration) · [Rotas de SPA](https://vercel.com/docs/frameworks/frontend/vite)
6. Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` apenas em Production. Configure os valores antes do build, pois o Vite os incorpora ao bundle. Use a chave publicável e mantenha as credenciais administrativas, do banco e do backup fora da Vercel. Confirme que o build executa pnpm 11.15.1 via Corepack.
7. Após a publicação, abra `/dashboard` direto em uma janela privada e confira o redirecionamento para login. Autentique-se, recarregue `/cartoes` e `/parceladas`, confira o painel e o catálogo, e verifique que o logout encerra o acesso. Registre o commit, a referência do projeto, a URL e o resultado da verificação sem incluir dados financeiros ou credenciais.

Em releases seguintes, se a versão antiga do frontend ainda estiver em uso, faça a migration primeiro somente quando compatível com ela. Divida mudanças incompatíveis em etapas. No caso de falha no frontend, volte a uma publicação compatível com o esquema atual. Para reverter dados, prepare e valide uma recuperação separada em um novo projeto. Um rollback da Vercel não modifica o banco. [Rollback na Vercel](https://vercel.com/docs/instant-rollback)

## Backup e recuperação

### Cobertura e ferramentas

O arquivo criptografado contém cartões, calendários, categorias, compras, assinaturas e versões da única conta, lidos no mesmo snapshot do banco. O manifesto registra as migrations aplicadas. O esquema e as permissões são recriados pelas migrations do Git. No destino, recrie a conta manualmente e forneça seu novo UUID. A restauração preserva os identificadores dos registros e associa os vínculos ao novo usuário. Senhas, hashes, tokens de sessão, chaves e configurações do Supabase Auth não fazem parte da cópia. Após a recuperação, faça novo login e confira as configurações do provedor.

Os scripts usam Bash, cliente PostgreSQL 17, GNU Coreutils e GnuPG. Configure a conexão PostgreSQL pelo ambiente ou pelo serviço libpq com certificado e `sslmode=verify-full` no acesso remoto. Guarde a senha em um arquivo de credenciais com permissão 0600 ou em um cofre. Confira origem e destino antes de executar. [Opções de conexão PostgreSQL](https://www.postgresql.org/docs/17/libpq-connect.html)

1. Para exportar, importe somente a chave pública de backup no executor. Confira a impressão digital por um canal confiável. Execute `bash ops/backup/create.sh "$OWNER_UUID" "$BACKUP_FINGERPRINT" "$DESTINO_GPG"` com a conexão de origem já selecionada e um caminho fora do Git. O script só publica o arquivo local após a exportação e a criptografia terem êxito.
2. Para restaurar, aplique as mesmas migrations registradas no backup em um projeto novo e separado. Configure Auth, crie uma conta administrativa com credenciais novas e deixe o catálogo inicial intacto. Se o commit original for antigo, aplique migrations posteriores somente após conferir a restauração.
3. Em um ambiente privado com acesso à chave privada de backup, configure a conexão **do projeto novo** e execute `bash ops/backup/restore.sh "$NEW_OWNER_UUID" "$ARQUIVO_GPG"`. O script recusa um projeto que já tenha compromissos, catálogo alterado ou outra versão de esquema. As alterações são feitas em uma transação e os vínculos existentes com cartões e categorias inativos são preservados.
4. Valide login com a nova conta, contagem das seis tabelas, valores e versões de exemplo, ausência de acesso anônimo e consistência do dashboard. Revise RLS e Auth antes de apontar qualquer publicação ao projeto recuperado. Em produção, a troca do projeto na Vercel exige um novo build.

### Backup manual no Google Drive pessoal

1. Com a conexão de origem configurada, gere um arquivo `.gpg` com `bash ops/backup/create.sh "$OWNER_UUID" "$BACKUP_FINGERPRINT" "$DESTINO_GPG"`. Use um nome com a data, como `previsto-2026-11-27.gpg`. Guarde a chave privada de restauração separadamente do Drive.
2. Abra o Google Drive e envie o arquivo para uma pasta privada dedicada ao Previsto. Confira se o arquivo apareceu com o tamanho esperado. Na primeira execução, baixe uma cópia e compare-a com o arquivo local usando `sha256sum`.
3. Faça uma cópia por semana e antes de uma migration que possa alterar dados. Depois de conferir a nova cópia, mantenha as 12 cópias mais recentes bem-sucedidas e descarte as mais antigas.
