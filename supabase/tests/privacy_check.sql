-- Privacy checks. Run on a throwaway local Postgres only, never on the live project:
--   psql -f supabase/tests/auth_stub.sql -f supabase/migrations/*.sql -f supabase/seed.sql -f supabase/tests/privacy_check.sql
-- Expected: participants see only their own answers, the sponsor sees no individual rows,
-- private reflections stay private, and nobody can make themselves admin.
grant usage on schema public, auth to authenticated;
grant all on all tables in schema public to authenticated;
grant execute on all functions in schema auth to authenticated;
-- users: vera(fac) a1..a6 participants, hr sponsor, outsider
insert into auth.users(id,email) select ('00000000-0000-0000-0000-00000000000'||i)::uuid, 'u'||i||'@x' from generate_series(0,9) i;
update profiles set is_admin=false;
insert into templates(slug,name,weeks,graduation_steps) values ('x','x',1,1) on conflict do nothing;
insert into cohorts(id,template_id,name,start_date) select '11111111-1111-1111-1111-111111111111', id, 'UBS pilot', '2027-01-11' from templates where slug='the-limit-is-you';
insert into memberships values ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-000000000000','facilitator');
insert into memberships select '11111111-1111-1111-1111-111111111111',('00000000-0000-0000-0000-00000000000'||i)::uuid,'participant' from generate_series(1,6) i;
insert into memberships values ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-000000000007','sponsor');
select count(*) as cohort_steps from cohort_steps;
insert into assessments(user_id,cohort_id,kind,scores) select ('00000000-0000-0000-0000-00000000000'||i)::uuid,'11111111-1111-1111-1111-111111111111','start', jsonb_build_object('Trust', 4+i, 'Judgement', 5) from generate_series(1,6) i;
insert into reflections(user_id,cohort_step_id,answers) select '00000000-0000-0000-0000-000000000001', id, '{"q":"private"}' from cohort_steps limit 1;

set role authenticated;
-- participant 2 should not see participant 1's reflection or assessment
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
select 'p2 sees reflections' t, count(*) from reflections;
select 'p2 sees assessments' t, count(*) from assessments;
select 'p2 sees memberships' t, count(*) from memberships;
-- sponsor
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000007';
select 'sponsor sees assessments' t, count(*) from assessments;
select 'sponsor sees reflections' t, count(*) from reflections;
select 'sponsor sees profiles' t, count(*) from profiles;
select * from company_summary('11111111-1111-1111-1111-111111111111');
-- facilitator
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000000';
select 'fac sees assessments' t, count(*) from assessments;
select 'fac sees private reflections' t, count(*) from reflections;
-- outsider
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000009';
select 'outsider sees cohorts' t, count(*) from cohorts;
-- participant tries to make self admin
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
update profiles set is_admin = true where id = auth.uid();
reset role;
select 'p3 admin?' t, is_admin from profiles where id='00000000-0000-0000-0000-000000000003';
