\set ON_ERROR_STOP on
begin transaction isolation level repeatable read read only;
select set_config('previsto.backup_owner', :'owner_id', true) as source_owner \gset

do $$
begin
  if not exists (select 1 from auth.users where id = current_setting('previsto.backup_owner')::uuid) then
    raise exception 'Backup owner not found';
  end if;
end;
$$;

select jsonb_build_object(
  'format', 1,
  'owner', :'owner_id'::uuid,
  'migrations', (select jsonb_agg(version order by version) from supabase_migrations.schema_migrations),
  'categories', (select coalesce(jsonb_agg(t order by t.id), '[]') from public.categories t where t.user_id = :'owner_id'::uuid),
  'cards', (select coalesce(jsonb_agg(t order by t.id), '[]') from public.cards t where t.user_id = :'owner_id'::uuid),
  'card_calendars', (select coalesce(jsonb_agg(t order by t.id), '[]') from public.card_calendars t where t.user_id = :'owner_id'::uuid),
  'purchases', (select coalesce(jsonb_agg(t order by t.id), '[]') from public.purchases t where t.user_id = :'owner_id'::uuid),
  'subscriptions', (select coalesce(jsonb_agg(t order by t.id), '[]') from public.subscriptions t where t.user_id = :'owner_id'::uuid),
  'subscription_versions', (select coalesce(jsonb_agg(t order by t.id), '[]') from public.subscription_versions t where t.user_id = :'owner_id'::uuid)
);
commit;
