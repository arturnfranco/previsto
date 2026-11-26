begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(15);

insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000005'),
  ('00000000-0000-4000-8000-000000000006');
set local role anon;
select throws_ok('select id from public.purchases', '42501', null, 'anonymous cannot read purchases');
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000006', true);
select set_config('test.foreign_category', (select id::text from public.categories where name = 'Outros'), true);
select set_config('test.foreign_card', public.create_card('Foreign','Bank','#123456','2026-01-01',10,7)::text, true);
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000005', true);
select set_config('test.category', (select id::text from public.categories where name = 'Outros'), true);
select set_config('test.card', public.create_card('Owner','Bank','#123456','2026-01-01',10,7)::text, true);

prepare add_purchase(uuid, uuid, integer, integer, date) as
  insert into public.purchases (card_id, category_id, description, total_amount_cents, installment_count, first_invoice_month)
    values ($1, $2, 'Test purchase', $3, $4, $5);

select throws_ok($$execute add_purchase(current_setting('test.foreign_card')::uuid,current_setting('test.category')::uuid,10000,3,'2026-06-01')$$, '23514', null, 'rejects a foreign card');
select throws_ok($$execute add_purchase(current_setting('test.card')::uuid,current_setting('test.foreign_category')::uuid,10000,3,'2026-06-01')$$, '23514', null, 'rejects a foreign category');
select throws_ok($$execute add_purchase(current_setting('test.card')::uuid,null,10000,3,'2026-06-01')$$, '23514', null, 'requires a category');
select throws_ok($$execute add_purchase(current_setting('test.card')::uuid,current_setting('test.category')::uuid,2,3,'2026-06-01')$$, '23514', null, 'rejects zero-valued installments');
select throws_ok($$execute add_purchase(current_setting('test.card')::uuid,current_setting('test.category')::uuid,100000000,3,'2026-06-01')$$, '23514', null, 'rejects excessive total');
select throws_ok($$execute add_purchase(current_setting('test.card')::uuid,current_setting('test.category')::uuid,10000,3,'2026-06-10')$$, '23514', null, 'normalizes payment month to its first day');
select lives_ok($$execute add_purchase(current_setting('test.card')::uuid,current_setting('test.category')::uuid,10000,3,'2026-06-01')$$, 'owner can register a historical purchase without a purchase date');
select throws_ok($$delete from public.cards where id = current_setting('test.card')::uuid$$, '23503', null, 'linked card cannot be deleted');
select throws_ok($$delete from public.categories where id = current_setting('test.category')::uuid$$, '23503', null, 'linked category cannot be deleted');
update public.cards set active = false where id = current_setting('test.card')::uuid;
select throws_ok($$execute add_purchase(current_setting('test.card')::uuid,current_setting('test.category')::uuid,10000,3,'2026-06-01')$$, '23514', null, 'inactive card blocks new links');
update public.cards set active = true where id = current_setting('test.card')::uuid;
update public.categories set active = false where id = current_setting('test.category')::uuid;
select throws_ok($$execute add_purchase(current_setting('test.card')::uuid,current_setting('test.category')::uuid,10000,3,'2026-06-01')$$, '23514', null, 'inactive category blocks new links');
update public.cards set active = false where id = current_setting('test.card')::uuid;
select lives_ok($$update public.purchases set total_amount_cents = 9000$$, 'existing purchase stays editable with inactive links');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000006', true);
select is((select count(*) from public.purchases), 0::bigint, 'another account cannot see purchases');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000005', true);
delete from public.purchases;
select is((select count(*) from public.purchases), 0::bigint, 'owner can delete a purchase');

select * from finish();
rollback;
