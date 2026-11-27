select set_config('previsto.restore_owner', :'owner_id', true) as target_owner \gset

do $$
declare
  archive jsonb;
  data jsonb;
  table_name text;
  target_owner uuid := current_setting('previsto.restore_owner')::uuid;
  source_owner uuid;
begin
  select convert_from(decode(encoded, 'base64'), 'UTF8')::jsonb
    into strict archive from pg_temp.previsto_restore_input;
  if archive->>'format' is distinct from '1' then
    raise exception 'Unsupported backup format';
  end if;
  source_owner := (archive->>'owner')::uuid;
  if source_owner is null or source_owner = target_owner then
    raise exception 'Restore requires a new account';
  end if;
  if archive->'migrations' is distinct from (
    select jsonb_agg(version order by version) from supabase_migrations.schema_migrations
  ) then
    raise exception 'Restore requires the same applied migrations as the backup';
  end if;

  -- Restore only into a new project with one account and the untouched initial catalog.
  lock table public.categories, public.cards, public.card_calendars, public.purchases,
    public.subscriptions, public.subscription_versions in share row exclusive mode;
  if (select count(*) from auth.users) <> 1
    or not exists (select 1 from auth.users where id = target_owner)
    or exists (select 1 from public.cards)
    or exists (select 1 from public.purchases)
    or exists (select 1 from public.subscriptions)
    or exists (select 1 from public.categories where user_id <> target_owner or not active)
    or (select array_agg(name order by name) from public.categories) is distinct from
       (select array_agg(name order by name) from private.initial_category_names() as names(name)) then
    raise exception 'Target is not a new Previsto project';
  end if;

  delete from public.categories where user_id = target_owner;
  foreach table_name in array array[
    'categories', 'cards', 'card_calendars', 'purchases', 'subscriptions', 'subscription_versions'
  ] loop
    if jsonb_typeof(archive->table_name) is distinct from 'array'
      or exists (select 1 from jsonb_array_elements(archive->table_name) as rows(item)
        where (item->>'user_id')::uuid is distinct from source_owner) then
      raise exception 'Invalid backup data for table %', table_name;
    end if;
    select coalesce(jsonb_agg(
      item || jsonb_build_object('user_id', target_owner) ||
      case when table_name in ('cards', 'categories') then '{"active": true}'::jsonb else '{}'::jsonb end
    ), '[]') into data from jsonb_array_elements(archive->table_name) as rows(item);
    execute format('insert into public.%1$I select * from jsonb_populate_recordset(null::public.%1$I, $1)', table_name)
      using data;
  end loop;

  -- Restore inactive flags after loading the commitments that predate deactivation.
  update public.cards as t set active = source.active
    from jsonb_populate_recordset(null::public.cards, archive->'cards') as source where t.id = source.id;
  update public.categories as t set active = source.active
    from jsonb_populate_recordset(null::public.categories, archive->'categories') as source where t.id = source.id;
end;
$$;
commit;
