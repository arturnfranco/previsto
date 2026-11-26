begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(15);

insert into auth.users(id) values
  ('00000000-0000-4000-8000-000000000003'),
  ('00000000-0000-4000-8000-000000000004');

set local role anon;
select throws_ok('select id from public.cards', '42501', null, 'anonymous cannot read cards');
select throws_ok($$select public.create_card('Test','Bank','#123456','2026-01-01',10,7)$$,
  '42501', null, 'anonymous cannot create a card');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true);
select throws_ok($$insert into public.cards(name,institution,color) values ('Test','Bank','#123456')$$,
  '42501', null, 'direct write cannot bypass initial calendar');
select throws_ok($$select public.create_card('Invalid','Bank','#123456','2026-01-01',10,0)$$,
  '23514', null, 'zero closing lead rejected');
select is((select count(*) from public.cards), 0::bigint, 'invalid initial calendar rolls back the card');
select set_config('test.card_id', public.create_card('Test','Bank','#123456','2026-01-01',10,7)::text, true);
select is((select count(*) from public.card_calendars), 1::bigint, 'initial calendar is visible to its owner');
select throws_ok($$select public.schedule_card_calendar(current_setting('test.card_id')::uuid,
  (now() at time zone 'America/Recife')::date - 1, 20, 7)$$, '23514', null, 'retroactive change rejected');
select lives_ok($$select public.schedule_card_calendar(current_setting('test.card_id')::uuid,
  (now() at time zone 'America/Recife')::date + 2, 20, 7)$$, 'allows later calendar');
select lives_ok($$select public.schedule_card_calendar(current_setting('test.card_id')::uuid,
  (now() at time zone 'America/Recife')::date + 1, 15, 7)$$, 'allows earlier calendar before scheduled one');
select throws_ok($$select public.schedule_card_calendar(current_setting('test.card_id')::uuid,
  (now() at time zone 'America/Recife')::date + 1, 25, 7)$$, '23505', null, 'duplicate effective date rejected');
select results_eq($$select due_day from public.card_calendars order by effective_from$$,
  'values (10),(15),(20)', 'calendar sequence preserves all versions');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000004', true);
select is((select count(*) from public.cards), 0::bigint, 'another account cannot see the card');
select is((select count(*) from public.card_calendars), 0::bigint, 'another account cannot see its calendars');
select throws_ok($$select public.schedule_card_calendar(current_setting('test.card_id')::uuid,
  (now() at time zone 'America/Recife')::date + 3, 25, 7)$$, '42501', null, 'another account cannot schedule a calendar');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true);
delete from public.cards where id = current_setting('test.card_id')::uuid;
select is((select count(*) from public.card_calendars), 0::bigint, 'deleting an unlinked card removes its own calendars');

select * from finish();
rollback;
