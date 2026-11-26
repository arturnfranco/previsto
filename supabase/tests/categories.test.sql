begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(9);

insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002');

select is((select count(*) from public.categories where user_id in (
    '00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'
  )), 22::bigint, 'each test account gets its own catalog');

set local role anon;
select throws_ok('select id from public.categories', '42501', null, 'anonymous cannot read');
select throws_ok($$insert into public.categories(name) values ('Anon')$$, '42501', null, 'anonymous cannot write');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
select is((select count(*) from public.categories), 11::bigint, 'only the owner catalog is visible');
with changed as (update public.categories set active = false
  where user_id = '00000000-0000-4000-8000-000000000002' returning id)
select is((select count(*) from changed), 0::bigint, 'cross-account update has no effect');
with removed as (delete from public.categories
  where user_id = '00000000-0000-4000-8000-000000000002' returning id)
select is((select count(*) from removed), 0::bigint, 'cross-account delete has no effect');
select throws_ok($$insert into public.categories(user_id,name) values ('00000000-0000-4000-8000-000000000002','Other')$$,
  '42501', null, 'an account cannot assign another owner');
select throws_ok($$insert into public.categories(name) values (' ')$$, '23514', null, 'blank name rejected');
select throws_ok($$insert into public.categories(name) values (repeat('x', 121))$$, '23514', null, 'overlong name rejected');

select * from finish();
rollback;
