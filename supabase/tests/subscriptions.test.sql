begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(16);

insert into auth.users(id) values
  ('00000000-0000-4000-8000-000000000007'),
  ('00000000-0000-4000-8000-000000000008');
set local role anon;
select throws_ok('select id from public.subscriptions', '42501', null, 'anonymous cannot read');
select throws_ok($$select public.cancel_subscription(gen_random_uuid(), current_date)$$, '42501', null, 'anonymous cannot cancel');
reset role;
set local role authenticated;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000008', true);
select set_config('test.other_card', public.create_card('Other','Bank','#123456','2026-01-01',10,7)::text, true);
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000007', true);
select set_config('test.card', public.create_card('Original','Bank','#123456','2026-01-01',10,7)::text, true);
select set_config('test.next_card', public.create_card('Replacement','Bank','#123456','2026-01-01',20,7)::text, true);
select set_config('test.category', (select id::text from public.categories where name = 'Outros'), true);
select set_config('test.today', ((statement_timestamp() at time zone 'America/Recife')::date)::text, true);

prepare new_subscription(uuid, uuid, integer) as select public.create_subscription(
  'Monthly', $1, '2026-01-01', $2, $3, '');
prepare new_version(date, uuid) as select public.schedule_subscription_version(
  current_setting('test.subscription')::uuid, $1, $2, 7000);

select throws_ok($$execute new_subscription(current_setting('test.category')::uuid, current_setting('test.card')::uuid, 0)$$,
  '23514', null, 'rejects an invalid first amount');
select is((select count(*) from public.subscriptions), 0::bigint, 'a failed initial version rolls back creation');
select throws_ok($$execute new_subscription(current_setting('test.category')::uuid, current_setting('test.other_card')::uuid, 6000)$$,
  '23514', null, 'rejects foreign cards');
update public.categories set active = false where id = current_setting('test.category')::uuid;
select throws_ok($$execute new_subscription(current_setting('test.category')::uuid, current_setting('test.card')::uuid, 6000)$$,
  '23514', null, 'rejects inactive categories');
update public.categories set active = true where id = current_setting('test.category')::uuid;

select set_config('test.subscription', public.create_subscription(
  'Monthly', current_setting('test.category')::uuid, '2026-01-01', current_setting('test.card')::uuid, 6000, '')::text, true);
select throws_ok($$execute new_version(current_setting('test.today')::date - 1, current_setting('test.next_card')::uuid)$$,
  '23514', null, 'rejects retroactive version');
select lives_ok($$execute new_version(current_setting('test.today')::date + 1, current_setting('test.next_card')::uuid)$$,
  'saves a future version');
select throws_ok($$execute new_version(current_setting('test.today')::date + 1, current_setting('test.next_card')::uuid)$$,
  '23505', null, 'rejects duplicate effective date');
select throws_ok($$delete from public.cards where id = current_setting('test.card')::uuid$$,
  '23503', null, 'historical card cannot be deleted');
select throws_ok($$delete from public.categories where id = current_setting('test.category')::uuid$$,
  '23503', null, 'linked category cannot be deleted');
update public.cards set active = false where id = current_setting('test.next_card')::uuid;
select lives_ok($$execute new_version(current_setting('test.today')::date + 2, current_setting('test.next_card')::uuid)$$,
  'preserves an existing inactive card link when changing the amount');
select lives_ok($$select public.cancel_subscription(current_setting('test.subscription')::uuid,current_setting('test.today')::date - 1)$$,
  'allows a retroactive cancellation');
select throws_ok($$execute new_version(current_setting('test.today')::date + 3, current_setting('test.next_card')::uuid)$$,
  '23514', null, 'rejects versions after cancellation');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000008', true);
select is((select count(*) from public.subscription_versions), 0::bigint, 'other accounts cannot see versions');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000007', true);
delete from public.subscriptions where id = current_setting('test.subscription')::uuid;
select is((select count(*) from public.subscription_versions), 0::bigint, 'deletion removes all versions');

select * from finish();
rollback;
