create table public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 120),
  institution text not null check (institution = btrim(institution) and char_length(institution) between 1 and 120),
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  active boolean not null default true,
  unique (user_id, id)
);

create table public.card_calendars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  card_id uuid not null,
  effective_from date not null check (isfinite(effective_from)),
  due_day integer not null check (due_day between 1 and 31),
  closing_lead_days integer not null check (closing_lead_days > 0),
  foreign key (user_id, card_id) references public.cards(user_id, id) on delete cascade,
  unique (user_id, card_id, effective_from)
);

alter table public.cards enable row level security;
alter table public.card_calendars enable row level security;
revoke all on public.cards, public.card_calendars from anon, authenticated;
grant select, delete on public.cards to authenticated;
grant update (name, institution, color, active) on public.cards to authenticated;
grant select on public.card_calendars to authenticated;

create policy cards_read on public.cards for select to authenticated
  using ((select auth.uid()) = user_id);
create policy cards_edit on public.cards for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy cards_delete on public.cards for delete to authenticated
  using ((select auth.uid()) = user_id);
create policy calendars_read on public.card_calendars for select to authenticated
  using ((select auth.uid()) = user_id);

-- The owner is always derived from the session. Direct inserts cannot omit the calendar.
create function public.create_card(
  card_name text, institution_name text, card_color text,
  known_since date, day_of_month integer, lead_days integer
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  new_card_id uuid;
begin
  if owner_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  insert into public.cards (user_id, name, institution, color)
    values (owner_id, card_name, institution_name, card_color)
    returning id into new_card_id;
  insert into public.card_calendars (user_id, card_id, effective_from, due_day, closing_lead_days)
    values (owner_id, new_card_id, known_since, day_of_month, lead_days);
  return new_card_id;
end;
$$;

-- Appending versions preserves the history and keeps previously scheduled changes.
create function public.schedule_card_calendar(
  target_card uuid, starts_on date, day_of_month integer, lead_days integer
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  new_calendar_id uuid;
begin
  if owner_id is null or not exists (
    select 1 from public.cards where id = target_card and user_id = owner_id
  ) then
    raise exception 'Card not found' using errcode = '42501';
  end if;
  if starts_on < (statement_timestamp() at time zone 'America/Recife')::date then
    raise exception 'Calendar change cannot start in the past' using errcode = '23514';
  end if;
  insert into public.card_calendars (user_id, card_id, effective_from, due_day, closing_lead_days)
    values (owner_id, target_card, starts_on, day_of_month, lead_days)
    returning id into new_calendar_id;
  return new_calendar_id;
end;
$$;

revoke all on function public.create_card(text,text,text,date,integer,integer) from public, anon, authenticated;
revoke all on function public.schedule_card_calendar(uuid,date,integer,integer) from public, anon, authenticated;
grant execute on function public.create_card(text,text,text,date,integer,integer) to authenticated;
grant execute on function public.schedule_card_calendar(uuid,date,integer,integer) to authenticated;
