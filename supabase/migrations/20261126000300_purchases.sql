create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  card_id uuid not null,
  category_id uuid not null,
  description text not null check (description = btrim(description) and char_length(description) between 1 and 120),
  total_amount_cents integer not null check (total_amount_cents between installment_count and 99999999),
  installment_count integer not null check (installment_count between 2 and 120),
  purchase_date date check (purchase_date between date '0001-01-01' and date '9999-12-31'),
  first_invoice_month date not null check (
    first_invoice_month >= date '0001-01-01' and
    extract(day from first_invoice_month) = 1 and
    first_invoice_month + make_interval(months => installment_count - 1) <= date '9999-12-01'
  ),
  notes text check (char_length(notes) <= 1000),
  foreign key (user_id, card_id) references public.cards(user_id, id),
  foreign key (user_id, category_id) references public.categories(user_id, id)
);

create index purchases_owner_card on public.purchases (user_id, card_id);
create index purchases_owner_category on public.purchases (user_id, category_id);

alter table public.purchases enable row level security;
revoke all on public.purchases from anon, authenticated;
grant select, insert, delete on public.purchases to authenticated;
grant update (card_id, category_id, description, total_amount_cents, installment_count, purchase_date, first_invoice_month, notes)
  on public.purchases to authenticated;
create policy purchases_read on public.purchases for select to authenticated
  using ((select auth.uid()) = user_id);
create policy purchases_add on public.purchases for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy purchases_edit on public.purchases for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy purchases_delete on public.purchases for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Lock links while validating to serialize writes with deactivation.
create function private.check_purchase_links()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.card_id is distinct from old.card_id then
    perform 1 from public.cards where id = new.card_id and user_id = new.user_id and active for share;
    if not found then raise exception 'An active card is required' using errcode = '23514'; end if;
  end if;
  if tg_op = 'INSERT' or new.category_id is distinct from old.category_id then
    perform 1 from public.categories where id = new.category_id and user_id = new.user_id and active for share;
    if not found then raise exception 'An active category is required' using errcode = '23514'; end if;
  end if;
  return new;
end;
$$;
create trigger check_purchase_links before insert or update on public.purchases
  for each row execute function private.check_purchase_links();
