create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 120),
  start_date date not null check (start_date between date '0001-01-01' and date '9999-12-31'),
  end_date date check (end_date between date '0001-01-01' and date '9999-12-31'),
  notes text check (char_length(notes) <= 1000),
  foreign key (user_id, category_id) references public.categories(user_id, id),
  unique (user_id, id)
);

create table public.subscription_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  subscription_id uuid not null,
  card_id uuid not null,
  amount_cents integer not null check (amount_cents between 1 and 99999999),
  effective_from date not null check (effective_from between date '0001-01-01' and date '9999-12-31'),
  foreign key (user_id, subscription_id) references public.subscriptions(user_id, id) on delete cascade,
  foreign key (user_id, card_id) references public.cards(user_id, id),
  unique (user_id, subscription_id, effective_from)
);

create index subscriptions_owner_category on public.subscriptions(user_id, category_id);
create index subscription_versions_owner_card on public.subscription_versions(user_id, card_id);

alter table public.subscriptions enable row level security;
alter table public.subscription_versions enable row level security;
revoke all on public.subscriptions, public.subscription_versions from anon, authenticated;
grant select, delete on public.subscriptions to authenticated;
grant select on public.subscription_versions to authenticated;
create policy subscriptions_read on public.subscriptions for select to authenticated using ((select auth.uid()) = user_id);
create policy subscriptions_delete on public.subscriptions for delete to authenticated using ((select auth.uid()) = user_id);
create policy subscription_versions_read on public.subscription_versions for select to authenticated using ((select auth.uid()) = user_id);

-- Mutations derive ownership from the session and lock links against deactivation.
create function public.create_subscription(
  subscription_name text, target_category uuid, first_charge date,
  target_card uuid, charge_cents integer, subscription_notes text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  new_id uuid;
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform 1 from public.cards where id = target_card and user_id = owner_id and active for share;
  if not found then raise exception 'An active card is required' using errcode = '23514'; end if;
  perform 1 from public.categories where id = target_category and user_id = owner_id and active for share;
  if not found then raise exception 'An active category is required' using errcode = '23514'; end if;
  insert into public.subscriptions(user_id, category_id, name, start_date, notes)
    values (owner_id, target_category, subscription_name, first_charge, subscription_notes) returning id into new_id;
  insert into public.subscription_versions(user_id, subscription_id, card_id, amount_cents, effective_from)
    values (owner_id, new_id, target_card, charge_cents, first_charge);
  return new_id;
end;
$$;

create function public.schedule_subscription_version(
  target_subscription uuid, starts_on date, target_card uuid, charge_cents integer
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  subscription public.subscriptions%rowtype;
  previous_card uuid;
  new_id uuid;
begin
  select * into subscription from public.subscriptions
    where id = target_subscription and user_id = owner_id for update;
  if not found then raise exception 'Subscription not found' using errcode = '42501'; end if;
  if starts_on < greatest(subscription.start_date, (statement_timestamp() at time zone 'America/Recife')::date)
    or (subscription.end_date is not null and starts_on >= subscription.end_date) then
    raise exception 'Date outside the allowed subscription period' using errcode = '23514';
  end if;
  select card_id into previous_card from public.subscription_versions
    where user_id = owner_id and subscription_id = target_subscription and effective_from <= starts_on
    order by effective_from desc limit 1;
  perform 1 from public.cards
    where id = target_card and user_id = owner_id and (active or id = previous_card) for share;
  if not found then raise exception 'An active card is required for a new link' using errcode = '23514'; end if;
  insert into public.subscription_versions(user_id, subscription_id, card_id, amount_cents, effective_from)
    values (owner_id, target_subscription, target_card, charge_cents, starts_on) returning id into new_id;
  return new_id;
end;
$$;

create function public.cancel_subscription(target_subscription uuid, ends_on date)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if ends_on is null then raise exception 'Cancellation date required' using errcode = '23514'; end if;
  update public.subscriptions set end_date = ends_on
    where id = target_subscription and user_id = auth.uid() and end_date is null;
  if not found then raise exception 'Subscription unavailable for cancellation' using errcode = '42501'; end if;
end;
$$;

revoke all on function public.create_subscription(text,uuid,date,uuid,integer,text) from public, anon, authenticated;
revoke all on function public.schedule_subscription_version(uuid,date,uuid,integer) from public, anon, authenticated;
revoke all on function public.cancel_subscription(uuid,date) from public, anon, authenticated;
grant execute on function public.create_subscription(text,uuid,date,uuid,integer,text) to authenticated;
grant execute on function public.schedule_subscription_version(uuid,date,uuid,integer) to authenticated;
grant execute on function public.cancel_subscription(uuid,date) to authenticated;
