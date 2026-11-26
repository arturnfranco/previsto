create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120 and name = btrim(name)),
  active boolean not null default true,
  unique (user_id, id)
);

alter table public.categories enable row level security;
revoke all on public.categories from anon, authenticated;
grant select, insert, delete on public.categories to authenticated;
grant update (name, active) on public.categories to authenticated;

create policy categories_select on public.categories
  for select to authenticated using ((select auth.uid()) = user_id);
create policy categories_insert on public.categories
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy categories_update on public.categories
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy categories_delete on public.categories
  for delete to authenticated using ((select auth.uid()) = user_id);

create schema if not exists private;

create function private.initial_category_names()
returns setof text language sql immutable set search_path = '' as $$
  values ('Alimentação'), ('Casa e decoração'), ('Educação'),
    ('Eletrônicos e tecnologia'), ('Saúde e bem-estar'), ('Vestuário e acessórios'),
    ('Transporte'), ('Viagens'), ('Lazer e entretenimento'),
    ('Serviços digitais e softwares'), ('Outros');
$$;

-- Auth creates users under a different role. Only this trigger provisions the catalog.
create function private.seed_categories_for_account()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.categories (user_id, name)
    select new.id, name from private.initial_category_names() as name;
  return new;
end;
$$;

revoke all on function private.seed_categories_for_account() from public, anon, authenticated;
create trigger seed_categories_for_account after insert on auth.users
  for each row execute function private.seed_categories_for_account();

insert into public.categories (user_id, name)
  select users.id, names.name from auth.users as users
  cross join private.initial_category_names() as names(name);
