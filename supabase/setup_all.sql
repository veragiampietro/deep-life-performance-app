-- DeepLife Performance: complete database setup for a NEW project. Paste into Supabase SQL Editor and click Run once.
-- (An existing project only needs the migrations it has not run yet, from supabase/migrations/.)

-- DeepLife Performance: initial schema
-- Privacy is enforced here, with row-level security on every table.
-- Participants see their own data; facilitators see their cohorts;
-- company sponsors never read tables directly, only group summaries (min. 5 people).

create extension if not exists pgcrypto;

create type public.member_role as enum ('participant', 'facilitator', 'sponsor');
create type public.step_kind as enum ('in_person', 'check_in', 'mission');
create type public.mission_status as enum ('proposed', 'chosen', 'archived');
create type public.assessment_kind as enum ('start', 'mid', 'final', 'follow_up');
create type public.post_kind as enum ('update', 'feed');

-- People and groups ---------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  weeks int not null,
  graduation_steps int not null
);

create table public.template_steps (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.templates (id) on delete cascade,
  position int not null,
  week int not null,
  kind public.step_kind not null,
  title text not null,
  detail text,
  unique (template_id, position)
);

create table public.cohorts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete set null,
  template_id uuid not null references public.templates (id),
  name text not null,
  start_date date not null,
  status text not null default 'planned' check (status in ('planned', 'running', 'finished')),
  created_at timestamptz not null default now()
);

create table public.memberships (
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  primary key (cohort_id, user_id, role)
);

-- Programme -----------------------------------------------------------------
create table public.cohort_steps (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  template_step_id uuid not null references public.template_steps (id),
  due_date date,
  unlocked boolean not null default false,
  unique (cohort_id, template_step_id)
);

create table public.step_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  cohort_step_id uuid not null references public.cohort_steps (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, cohort_step_id)
);

-- Missions ------------------------------------------------------------------
create table public.missions (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  round int not null,
  text text not null check (char_length(text) between 3 and 280),
  proposed_by uuid references public.profiles (id) on delete set null,
  status public.mission_status not null default 'proposed',
  created_at timestamptz not null default now()
);

create table public.votes (
  mission_id uuid not null references public.missions (id) on delete cascade,
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  round int not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, cohort_id, round)
);

create table public.mission_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  mission_id uuid not null references public.missions (id) on delete cascade,
  day date not null,
  primary key (user_id, mission_id, day)
);

-- Growth --------------------------------------------------------------------
create table public.breathing_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  done_on date not null default current_date,
  exercise text not null,
  minutes numeric(5,1) not null check (minutes > 0)
);

create table public.reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  cohort_step_id uuid not null references public.cohort_steps (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  shared_with_facilitator boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, cohort_step_id)
);

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  kind public.assessment_kind not null,
  scores jsonb not null default '{}'::jsonb,   -- { "Self-regulation": 1-10, ... six skills }
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, cohort_id, kind)
);

create table public.observations (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  subject_id uuid not null references public.profiles (id) on delete cascade,
  facilitator_id uuid not null references public.profiles (id) on delete cascade,
  skill text not null,
  note text,
  created_at timestamptz not null default now()
);

create table public.peer_feedback (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  skill text not null,
  score int not null check (score between 1 and 10),
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  kind public.post_kind not null default 'feed',
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- Helpers (security definer, so policies don't recurse) ----------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
$$;

create or replace function public.has_role(c uuid, r public.member_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where cohort_id = c and user_id = auth.uid() and role = r)
$$;

create or replace function public.is_member(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where cohort_id = c and user_id = auth.uid() and role in ('participant', 'facilitator'))
$$;

create or replace function public.is_facilitator(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or public.has_role(c, 'facilitator')
$$;

create or replace function public.facilitates_user(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from memberships f join memberships p on p.cohort_id = f.cohort_id
    where f.user_id = auth.uid() and f.role = 'facilitator' and p.user_id = u)
$$;

create or replace function public.step_cohort(s uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select cohort_id from cohort_steps where id = s
$$;

-- New sign-ups get a profile ----------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name) values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row-level security ----------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.templates enable row level security;
alter table public.template_steps enable row level security;
alter table public.cohorts enable row level security;
alter table public.memberships enable row level security;
alter table public.cohort_steps enable row level security;
alter table public.step_progress enable row level security;
alter table public.missions enable row level security;
alter table public.votes enable row level security;
alter table public.mission_days enable row level security;
alter table public.breathing_sessions enable row level security;
alter table public.reflections enable row level security;
alter table public.assessments enable row level security;
alter table public.observations enable row level security;
alter table public.peer_feedback enable row level security;
alter table public.posts enable row level security;

-- profiles: yourself, people in your cohorts (names only matter), admin
create policy profiles_read on public.profiles for select using (
  id = auth.uid() or public.is_admin() or exists (
    select 1 from memberships a join memberships b on a.cohort_id = b.cohort_id
    where a.user_id = auth.uid() and b.user_id = profiles.id and a.role in ('participant','facilitator')));
create policy profiles_update_self on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and is_admin = public.is_admin());
create policy profiles_admin on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- reference data
create policy templates_read on public.templates for select using (auth.uid() is not null);
create policy template_steps_read on public.template_steps for select using (auth.uid() is not null);
create policy templates_admin on public.templates for all using (public.is_admin()) with check (public.is_admin());
create policy template_steps_admin on public.template_steps for all using (public.is_admin()) with check (public.is_admin());
create policy companies_admin on public.companies for all using (public.is_admin()) with check (public.is_admin());
create policy companies_read on public.companies for select using (
  exists (select 1 from cohorts c join memberships m on m.cohort_id = c.id where c.company_id = companies.id and m.user_id = auth.uid()));

-- cohorts and memberships
create policy cohorts_read on public.cohorts for select using (
  public.is_admin() or exists (select 1 from memberships m where m.cohort_id = cohorts.id and m.user_id = auth.uid()));
create policy cohorts_admin on public.cohorts for all using (public.is_admin()) with check (public.is_admin());
create policy memberships_read on public.memberships for select using (
  user_id = auth.uid() or public.is_facilitator(cohort_id) or (public.is_member(cohort_id) and role <> 'sponsor'));
create policy memberships_manage on public.memberships for all using (public.is_facilitator(cohort_id)) with check (public.is_facilitator(cohort_id));

-- cohort steps
create policy cohort_steps_read on public.cohort_steps for select using (public.is_member(cohort_id) or public.is_facilitator(cohort_id));
create policy cohort_steps_manage on public.cohort_steps for all using (public.is_facilitator(cohort_id)) with check (public.is_facilitator(cohort_id));

-- step progress: own rows; facilitators read and mark (e.g. in-person attendance)
create policy progress_own on public.step_progress for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_member(public.step_cohort(cohort_step_id)));
create policy progress_facilitator on public.step_progress for all using (public.is_facilitator(public.step_cohort(cohort_step_id)))
  with check (public.is_facilitator(public.step_cohort(cohort_step_id)));

-- missions: cohort members read and propose; facilitators choose
create policy missions_read on public.missions for select using (public.is_member(cohort_id) or public.is_facilitator(cohort_id));
create policy missions_propose on public.missions for insert with check (
  public.has_role(cohort_id, 'participant') and proposed_by = auth.uid() and status = 'proposed');
create policy missions_manage on public.missions for all using (public.is_facilitator(cohort_id)) with check (public.is_facilitator(cohort_id));

-- votes: you see your own vote; totals via mission_vote_totals(); facilitators see all
create policy votes_own on public.votes for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.has_role(cohort_id, 'participant'));
create policy votes_facilitator on public.votes for select using (public.is_facilitator(cohort_id));

-- personal tracking: own rows, facilitator can read
create policy mission_days_own on public.mission_days for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy mission_days_fac on public.mission_days for select using (public.facilitates_user(user_id));
create policy breathing_own on public.breathing_sessions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy breathing_fac on public.breathing_sessions for select using (public.facilitates_user(user_id));
create policy assessments_own on public.assessments for all using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_member(cohort_id));
create policy assessments_fac on public.assessments for select using (public.is_facilitator(cohort_id));

-- reflections: private unless the participant shares them
create policy reflections_own on public.reflections for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy reflections_shared on public.reflections for select using (
  shared_with_facilitator and public.is_facilitator(public.step_cohort(cohort_step_id)));

-- observations: facilitators only
create policy observations_fac on public.observations for all using (public.is_facilitator(cohort_id)) with check (public.is_facilitator(cohort_id));

-- peer feedback: write your own; nobody reads raw rows except admin (scores come out combined)
create policy peer_write on public.peer_feedback for insert with check (
  from_id = auth.uid() and public.has_role(cohort_id, 'participant'));
create policy peer_admin on public.peer_feedback for select using (public.is_admin());

-- posts: members read; members write feed posts; facilitators write updates
create policy posts_read on public.posts for select using (public.is_member(cohort_id) or public.is_facilitator(cohort_id));
create policy posts_write on public.posts for insert with check (
  author_id = auth.uid() and ((kind = 'feed' and public.is_member(cohort_id)) or public.is_facilitator(cohort_id)));
create policy posts_delete on public.posts for delete using (author_id = auth.uid() or public.is_facilitator(cohort_id));

-- Group summaries ---------------------------------------------------------------
-- Vote totals per mission for one round, for cohort members.
create or replace function public.mission_vote_totals(c uuid, r int)
returns table (mission_id uuid, votes bigint)
language sql stable security definer set search_path = public as $$
  select m.id, count(v.user_id)
  from missions m left join votes v on v.mission_id = m.id
  where m.cohort_id = c and m.round = r and (public.is_member(c) or public.is_facilitator(c))
  group by m.id
$$;

-- Company view: group figures only, hidden when fewer than 5 people contributed.
create or replace function public.company_summary(c uuid)
returns table (participants int, avg_steps_completed numeric, assessment_kind public.assessment_kind, respondents int, skill text, avg_score numeric)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare n int;
begin
  if not (public.has_role(c, 'sponsor') or public.is_facilitator(c)) then
    raise exception 'not allowed';
  end if;
  select count(*) into n from memberships where cohort_id = c and role = 'participant';
  if n < 5 then
    return query select n, null::numeric, null::public.assessment_kind, null::int, null::text, null::numeric;
    return;
  end if;
  return query
    with steps as (
      select m.user_id, count(sp.cohort_step_id) as done
      from memberships m
      left join step_progress sp on sp.user_id = m.user_id and public.step_cohort(sp.cohort_step_id) = c
      where m.cohort_id = c and m.role = 'participant' group by m.user_id),
    scores as (
      select a.kind, a.user_id, s.key as skill, (s.value)::numeric as score
      from assessments a, jsonb_each_text(a.scores) s where a.cohort_id = c),
    agg as (
      select kind, skill, count(distinct user_id)::int as k, round(avg(score), 1) as av from scores group by kind, skill)
    select n, (select round(avg(done), 1) from steps), agg.kind, agg.k, agg.skill, agg.av
    from agg where agg.k >= 5;
end $$;

grant execute on function public.mission_vote_totals(uuid, int) to authenticated;
grant execute on function public.company_summary(uuid) to authenticated;
-- When a cohort is created, copy the template's steps into it.
create or replace function public.create_cohort_steps() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into cohort_steps (cohort_id, template_step_id, due_date)
  select new.id, ts.id, new.start_date + ((ts.week - 1) * 7)
  from template_steps ts where ts.template_id = new.template_id;
  return new;
end $$;

drop trigger if exists on_cohort_created on public.cohorts;
create trigger on_cohort_created after insert on public.cohorts
  for each row execute function public.create_cohort_steps();
-- The Limit Is You: 12 weeks, 15 steps, graduation at 12.
insert into public.templates (slug, name, weeks, graduation_steps)
values ('the-limit-is-you', 'The Limit Is You', 12, 12)
on conflict (slug) do nothing;

with t as (select id from public.templates where slug = 'the-limit-is-you')
insert into public.template_steps (template_id, position, week, kind, title, detail)
select t.id, s.position, s.week, s.kind::public.step_kind, s.title, s.detail from t, (values
  (1, 1, 'in_person', 'Beyond Control', 'Breath, calm, accepting discomfort'),
  (2, 2, 'check_in', 'Remote check-in', '45 minutes online'),
  (3, 3, 'mission', 'Mission 1', 'Set by Vera'),
  (4, 4, 'in_person', 'Stronger Together', 'Trust and breath holds in pairs'),
  (5, 5, 'mission', 'Mission 2', 'Voted by the group'),
  (6, 5, 'check_in', 'Remote check-in', '45 minutes online'),
  (7, 6, 'mission', 'Mission 3', 'Mid-point assessment'),
  (8, 7, 'in_person', 'The Mind Game', 'Freediving in a pool, small groups'),
  (9, 8, 'mission', 'Mission 4', 'Voted by the group'),
  (10, 8, 'check_in', 'Remote check-in', '45 minutes online'),
  (11, 9, 'mission', 'Mission 5', 'Voted by the group'),
  (12, 10, 'in_person', 'Beyond the Comfort Zone', 'Climbing'),
  (13, 11, 'mission', 'Mission 6', 'Your personal mission'),
  (14, 11, 'check_in', 'Remote check-in', '45 minutes online'),
  (15, 12, 'in_person', 'Leadership in Uncertainty', 'Off-site finale and graduation')
) as s(position, week, kind, title, detail)
on conflict (template_id, position) do nothing;
-- Phase 1: invite-only sign-up and automatic cohort membership.

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email) and email like '%@%'),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  role public.member_role not null default 'participant',
  full_name text,
  invited_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (email, cohort_id, role)
);
alter table public.invitations enable row level security;
create policy invitations_fac on public.invitations for all
  using (public.is_facilitator(cohort_id)) with check (public.is_facilitator(cohort_id));

-- Only invited emails can create an account (Supabase "Before User Created" hook).
create or replace function public.hook_invite_only(event jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := lower(event -> 'user' ->> 'email');
begin
  if exists (select 1 from invitations where email = e) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'message', 'This app is invitation only. Please ask Vera for an invitation.', 'http_code', 403));
end $$;
revoke execute on function public.hook_invite_only(jsonb) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.hook_invite_only(jsonb) to supabase_auth_admin;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function public.hook_invite_only(jsonb) from anon, authenticated;
  end if;
end $$;

-- Turn open invitations for an email into memberships.
create or replace function public.accept_invitations(uid uuid, e text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into memberships (cohort_id, user_id, role)
  select cohort_id, uid, role from invitations where email = lower(e) and accepted_at is null
  on conflict do nothing;
  update profiles p set full_name = coalesce(p.full_name, i.full_name)
  from invitations i where p.id = uid and i.email = lower(e) and i.full_name is not null;
  update invitations set accepted_at = now() where email = lower(e) and accepted_at is null;
end $$;
revoke execute on function public.accept_invitations(uuid, text) from public;

-- New account: create profile, then accept invitations.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name) values (new.id, lower(new.email), new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  perform public.accept_invitations(new.id, new.email);
  return new;
end $$;

-- Inviting someone who already has an account adds them right away.
create or replace function public.on_invitation_created() returns trigger
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  select id into uid from profiles where lower(email) = new.email;
  if uid is not null then perform public.accept_invitations(uid, new.email); end if;
  return new;
end $$;
create trigger invitation_created after insert on public.invitations
  for each row execute function public.on_invitation_created();

-- Participants may mark their own check-ins and missions done; anyone in the cohort
-- may record their reflection. Facilitators record in-person attendance.
-- (Covered by existing policies; nothing to add.)

-- Facilitator overview: one row per participant.
create or replace function public.cohort_overview(c uuid)
returns table (user_id uuid, full_name text, email text, steps_done int, overdue int, breathing_days_7 int, last_active date)
language sql stable security invoker set search_path = public as $$
  select p.id, p.full_name, p.email,
    (select count(*)::int from step_progress sp join cohort_steps cs on cs.id = sp.cohort_step_id where sp.user_id = p.id and cs.cohort_id = c),
    (select count(*)::int from cohort_steps cs where cs.cohort_id = c and cs.due_date < current_date
       and not exists (select 1 from step_progress sp where sp.user_id = p.id and sp.cohort_step_id = cs.id)),
    (select count(distinct done_on)::int from breathing_sessions b where b.user_id = p.id and b.done_on > current_date - 7),
    (select max(d) from (select max(done_on) d from breathing_sessions where user_id = p.id
       union all select max(completed_at)::date from step_progress where user_id = p.id) x)
  from memberships m join profiles p on p.id = m.user_id
  where m.cohort_id = c and m.role = 'participant' and public.is_facilitator(c)
  order by p.full_name nulls last, p.email
$$;
grant execute on function public.cohort_overview(uuid) to authenticated;

-- Whoever creates a cohort (Vera, as admin) becomes its facilitator.
create or replace function public.on_cohort_created_add_creator() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    insert into memberships (cohort_id, user_id, role) values (new.id, auth.uid(), 'facilitator') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger cohort_add_creator after insert on public.cohorts
  for each row execute function public.on_cohort_created_add_creator();

-- Personal missions (round 6) are visible only to the person who wrote them.
drop policy if exists missions_read on public.missions;
create policy missions_read on public.missions for select using (
  (public.is_member(cohort_id) or public.is_facilitator(cohort_id))
  and (round <> 6 or proposed_by = auth.uid()));
drop policy if exists missions_manage on public.missions;
create policy missions_manage on public.missions for all
  using (public.is_facilitator(cohort_id) and round <> 6)
  with check (public.is_facilitator(cohort_id) and round <> 6);

-- Company view, activity part: group figures only, hidden below 5 participants.
-- "Behind" = two or more steps past their date and not done.
create or replace function public.company_activity(c uuid)
returns table (participants int, avg_steps numeric, pct_on_track int, avg_breathing_days_7 numeric, steps_due int)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare n int; due int;
begin
  if not (public.has_role(c, 'sponsor') or public.is_facilitator(c)) then
    raise exception 'not allowed';
  end if;
  select count(*) into n from memberships where cohort_id = c and role = 'participant';
  select count(*) into due from cohort_steps where cohort_id = c and due_date < current_date;
  if n < 5 then
    return query select n, null::numeric, null::int, null::numeric, due;
    return;
  end if;
  return query
    with per as (
      select m.user_id,
        (select count(*) from step_progress sp join cohort_steps cs on cs.id = sp.cohort_step_id
          where sp.user_id = m.user_id and cs.cohort_id = c) as done,
        (select count(*) from cohort_steps cs where cs.cohort_id = c and cs.due_date < current_date
          and not exists (select 1 from step_progress sp where sp.user_id = m.user_id and sp.cohort_step_id = cs.id)) as overdue,
        (select count(distinct done_on) from breathing_sessions b where b.user_id = m.user_id and b.done_on > current_date - 7) as br
      from memberships m where m.cohort_id = c and m.role = 'participant')
    select n, round(avg(done), 1), (100 * count(*) filter (where overdue < 2) / n)::int, round(avg(br), 1), due from per;
end $$;
grant execute on function public.company_activity(uuid) to authenticated;
-- Phase 1b: reactions, satisfaction questionnaire, points and ranking.

-- Reactions on posts (icons instead of comments).
create table public.reactions (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null check (emoji in ('heart', 'strong', 'fire', 'calm', 'clap')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, emoji)
);
alter table public.reactions enable row level security;
create policy reactions_read on public.reactions for select using (
  exists (select 1 from posts p where p.id = post_id and (public.is_member(p.cohort_id) or public.is_facilitator(p.cohort_id))));
create policy reactions_own on public.reactions for insert with check (
  user_id = auth.uid() and exists (select 1 from posts p where p.id = post_id and (public.is_member(p.cohort_id) or public.is_facilitator(p.cohort_id))));
create policy reactions_delete on public.reactions for delete using (user_id = auth.uid());

-- Satisfaction questionnaire, 7 days after the last step.
create table public.satisfaction (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  overall int not null check (overall between 1 and 10),
  recommend int not null check (recommend between 0 and 10),
  answers jsonb not null default '{}'::jsonb,      -- free-text answers
  review text check (char_length(review) <= 1500),
  review_consent boolean not null default false,  -- Vera may publish the review
  review_name text,                               -- how to sign it, chosen by the participant
  created_at timestamptz not null default now(),
  unique (user_id, cohort_id)
);
alter table public.satisfaction enable row level security;
create policy satisfaction_own on public.satisfaction for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.has_role(cohort_id, 'participant'));
create policy satisfaction_fac on public.satisfaction for select using (public.is_facilitator(cohort_id));

-- Company: averages only, hidden below 5 answers. No text, no reviews.
create or replace function public.satisfaction_summary(c uuid)
returns table (respondents int, avg_overall numeric, nps int)
language plpgsql stable security definer set search_path = public as $$
declare n int;
begin
  if not (public.has_role(c, 'sponsor') or public.is_facilitator(c)) then raise exception 'not allowed'; end if;
  select count(*) into n from satisfaction where cohort_id = c;
  if n < 5 then return query select n, null::numeric, null::int; return; end if;
  return query select n, round(avg(overall), 1),
    (100 * (count(*) filter (where recommend >= 9) - count(*) filter (where recommend <= 6)) / n)::int
    from satisfaction where cohort_id = c;
end $$;
grant execute on function public.satisfaction_summary(uuid) to authenticated;

-- Points: secret bonus or penalty set by the facilitator. Participants only ever see totals.
create table public.point_adjustments (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  points int not null check (points between -100 and 100),
  reason text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.point_adjustments enable row level security;
create policy adjustments_fac on public.point_adjustments for all
  using (public.is_facilitator(cohort_id)) with check (public.is_facilitator(cohort_id));

alter table public.profiles add column if not exists hide_from_ranking boolean not null default false;

-- Ranking for one cohort. Visible to its participants and facilitators, never to sponsors.
-- Points: breathing day 1, mission day 2, step done 5, reflection 3, plus secret adjustments.
create or replace function public.cohort_ranking(c uuid)
returns table (user_id uuid, name text, breathing_days int, breathing_days_7 int, points int)
language sql stable security definer set search_path = public as $$
  with p as (
    select m.user_id, pr.full_name, pr.email, pr.hide_from_ranking from memberships m join profiles pr on pr.id = m.user_id
    where m.cohort_id = c and m.role = 'participant'),
  s as (
    select p.user_id, p.full_name, p.email, p.hide_from_ranking,
      (select count(distinct done_on)::int from breathing_sessions b join cohorts co on co.id = c
        where b.user_id = p.user_id and b.done_on >= co.start_date) as bd,
      (select count(distinct done_on)::int from breathing_sessions b where b.user_id = p.user_id and b.done_on > current_date - 7) as bd7,
      (select count(*)::int from mission_days md join missions mi on mi.id = md.mission_id where md.user_id = p.user_id and mi.cohort_id = c) as md,
      (select count(*)::int from step_progress sp join cohort_steps cs on cs.id = sp.cohort_step_id where sp.user_id = p.user_id and cs.cohort_id = c) as sd,
      (select count(*)::int from reflections r join cohort_steps cs on cs.id = r.cohort_step_id where r.user_id = p.user_id and cs.cohort_id = c) as rf,
      (select coalesce(sum(points), 0)::int from point_adjustments a where a.user_id = p.user_id and a.cohort_id = c) as adj
    from p)
  select s.user_id,
    case when public.is_facilitator(c) then coalesce(s.full_name, s.email)
         else coalesce(split_part(s.full_name, ' ', 1), 'A participant') end,
    s.bd, s.bd7, (s.bd + 2 * s.md + 5 * s.sd + 3 * s.rf + s.adj)::int
  from s
  where (public.has_role(c, 'participant') or public.is_facilitator(c))
    and (not s.hide_from_ranking or s.user_id = auth.uid() or public.is_facilitator(c))
  order by 5 desc, 3 desc
$$;
grant execute on function public.cohort_ranking(uuid) to authenticated;
-- Self-guided programme: open sign-up, weekly groups, preset missions, one video per week.
-- Corporate cohorts stay private: membership only comes from invitations or purchase.

-- Sign-up is open. If the "Before User Created" hook was set, remove it in Authentication > Hooks.
create or replace function public.hook_invite_only(event jsonb) returns jsonb
language sql stable as $$ select '{}'::jsonb $$;

alter table public.templates add column if not exists mode text not null default 'cohort' check (mode in ('cohort', 'self_guided'));
alter table public.template_steps add column if not exists mission text;     -- preset mission (self-guided)
alter table public.template_steps add column if not exists video_uid text;   -- Cloudflare Stream video id
alter table public.cohorts add column if not exists kind text not null default 'corporate' check (kind in ('corporate', 'self_guided'));

create or replace function public.is_self_guided(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from cohorts where id = c and kind = 'self_guided')
$$;

-- Purchases. Written by the payment webhook (service role) or by an admin (gifts, tests).
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email)),
  template_id uuid not null references public.templates (id),
  user_id uuid references public.profiles (id) on delete set null,
  cohort_id uuid references public.cohorts (id) on delete set null,
  source text not null default 'paddle' check (source in ('paddle', 'gift', 'test')),
  external_id text unique,           -- Paddle transaction id
  amount_cents int,
  currency text,
  created_at timestamptz not null default now()
);
alter table public.enrollments enable row level security;
create policy enrollments_own on public.enrollments for select using (
  user_id = auth.uid() or email = (select lower(email) from profiles where id = auth.uid()));
create policy enrollments_admin on public.enrollments for all using (public.is_admin()) with check (public.is_admin());

-- When a self-guided cohort is created, its missions are created from the template.
create or replace function public.on_cohort_seed_missions() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'self_guided' then
    insert into missions (cohort_id, round, text, status)
    select new.id, ts.week, coalesce(ts.mission, 'Mission for week ' || ts.week), 'chosen'
    from template_steps ts where ts.template_id = new.template_id;
  end if;
  return new;
end $$;
drop trigger if exists cohort_seed_missions on public.cohorts;
create trigger cohort_seed_missions after insert on public.cohorts
  for each row execute function public.on_cohort_seed_missions();

-- Has this person paid for the self-guided cohort? Week 1 is free; weeks 2 to 12 need a purchase.
create or replace function public.has_paid(c uuid, u uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from enrollments e left join profiles p on p.id = u
    where e.template_id = (select template_id from cohorts where id = c)
      and (e.user_id = u or e.email = lower(p.email)))
$$;
grant execute on function public.has_paid(uuid, uuid) to authenticated;

-- Round 6 privacy applies to corporate personal missions only.
drop policy if exists missions_read on public.missions;
create policy missions_read on public.missions for select using (
  (public.is_member(cohort_id) or public.is_facilitator(cohort_id))
  and case when public.is_self_guided(cohort_id) then round = 1 or public.has_paid(cohort_id) or public.is_facilitator(cohort_id)
           else round <> 6 or proposed_by = auth.uid() end);

-- Start the self-guided programme (free first week): join the group that starts next Monday,
-- or today if today is Monday. Returns the cohort. Calling it again returns the same cohort.
create or replace function public.join_self_guided() returns uuid
language plpgsql security definer set search_path = public as $$
declare start date; c uuid; t uuid;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select id into t from templates where slug = 'self-guided';
  select m.cohort_id into c from memberships m join cohorts co on co.id = m.cohort_id
    where m.user_id = auth.uid() and co.kind = 'self_guided' and m.role = 'participant' limit 1;
  if c is not null then return c; end if;
  start := current_date + ((8 - extract(isodow from current_date)::int) % 7);
  select id into c from cohorts where kind = 'self_guided' and template_id = t and start_date = start limit 1;
  if c is null then
    insert into cohorts (template_id, name, start_date, kind, status)
    values (t, 'Group of ' || to_char(start, 'DD Mon YYYY'), start, 'self_guided', 'planned') returning id into c;
    delete from memberships where cohort_id = c and role = 'facilitator' and user_id = auth.uid(); -- buyers are not facilitators
  end if;
  insert into memberships (cohort_id, user_id, role) values (c, auth.uid(), 'participant') on conflict do nothing;
  update enrollments set user_id = auth.uid(), cohort_id = c
    where cohort_id is null and (user_id = auth.uid() or email = (select lower(email) from profiles where id = auth.uid()));
  return c;
end $$;
grant execute on function public.join_self_guided() to authenticated;

-- Template: 12 weeks, one step a week. Titles, missions and videos are placeholders until the content is final.
insert into public.templates (slug, name, weeks, graduation_steps, mode)
values ('self-guided', 'Self-guided programme', 12, 10, 'self_guided')
on conflict (slug) do nothing;
with t as (select id from public.templates where slug = 'self-guided')
insert into public.template_steps (template_id, position, week, kind, title, detail, mission)
select t.id, w, w, 'mission'::public.step_kind, 'Week ' || w, 'Video, mission, daily breathing and Sunday check-in', 'Mission for week ' || w || ' (to be written)'
from t, generate_series(1, 12) w
on conflict (template_id, position) do nothing;
-- Breathing library videos, new points, worldwide ranking, personal look.

-- Vera's teaching video per breathing technique (Cloudflare Stream id).
create table if not exists public.breathing_videos (
  technique text primary key,
  week int not null default 1,
  video_uid text
);
alter table public.breathing_videos enable row level security;
create policy breathing_videos_read on public.breathing_videos for select using (auth.uid() is not null);
create policy breathing_videos_admin on public.breathing_videos for all using (public.is_admin()) with check (public.is_admin());
insert into public.breathing_videos (technique, week) values
  ('daily', 1), ('box', 1), ('diaphragm', 2), ('sigh', 3), ('bee', 4), ('nostril', 5), ('478', 6), ('breatheup', 7)
on conflict do nothing;

-- Corporate participants see every unlocked video; self-guided people need to have paid after week 1.
create or replace function public.can_watch_technique(t text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from breathing_videos v where v.technique = t and (
    v.week <= 1
    or exists (select 1 from memberships m join cohorts c on c.id = m.cohort_id where m.user_id = auth.uid() and c.kind = 'corporate')
    or exists (select 1 from memberships m join cohorts c on c.id = m.cohort_id where m.user_id = auth.uid() and c.kind = 'self_guided' and public.has_paid(c.id))))
$$;
grant execute on function public.can_watch_technique(text) to authenticated;

-- Personal look and public name.
alter table public.profiles add column if not exists display_name text check (char_length(display_name) <= 30);
alter table public.profiles add column if not exists prefs jsonb not null default '{}'::jsonb;   -- theme, style, avatar, guide

alter table public.point_adjustments drop constraint if exists point_adjustments_points_check;
alter table public.point_adjustments add constraint point_adjustments_points_check check (points between -1000 and 1000);

-- Points per person in one cohort:
-- 30 per breathing practice of 3+ minutes (at most 3 a day), 20 per mission day, 50 per step done, 30 per reflection, plus Vera's secret adjustments.
create or replace function public.member_points(u uuid, c uuid) returns int
language sql stable security definer set search_path = public as $$
  select (
    30 * (select coalesce(sum(least(n, 3)), 0) from (select count(*) n from breathing_sessions b join cohorts co on co.id = c
           where b.user_id = u and b.minutes >= 3 and b.done_on >= co.start_date - 7 group by b.done_on) d)
    + 20 * (select count(*) from mission_days md join missions mi on mi.id = md.mission_id where md.user_id = u and mi.cohort_id = c)
    + 50 * (select count(*) from step_progress sp join cohort_steps cs on cs.id = sp.cohort_step_id where sp.user_id = u and cs.cohort_id = c)
    + 30 * (select count(*) from reflections r join cohort_steps cs on cs.id = r.cohort_step_id where r.user_id = u and cs.cohort_id = c)
    + (select coalesce(sum(points), 0) from point_adjustments a where a.user_id = u and a.cohort_id = c)
  )::int
$$;
revoke execute on function public.member_points(uuid, uuid) from public, anon, authenticated;

create or replace function public.public_name(p public.profiles) returns text
language sql immutable as $$
  select coalesce(nullif(p.display_name, ''),
    nullif(trim(split_part(p.full_name, ' ', 1) || ' ' || left(split_part(p.full_name, ' ', 2), 1)), ''), 'Diver')
$$;

drop function if exists public.cohort_ranking(uuid);
create or replace function public.cohort_ranking(c uuid)
returns table (user_id uuid, name text, avatar jsonb, breathing_days int, breathing_days_7 int, points int)
language sql stable security definer set search_path = public as $$
  select pr.id,
    case when public.is_facilitator(c) then coalesce(pr.full_name, pr.email) else public.public_name(pr) end,
    pr.prefs -> 'avatar',
    (select count(distinct done_on)::int from breathing_sessions b join cohorts co on co.id = c where b.user_id = pr.id and b.done_on >= co.start_date - 7),
    (select count(distinct done_on)::int from breathing_sessions b where b.user_id = pr.id and b.done_on > current_date - 7),
    public.member_points(pr.id, c)
  from memberships m join profiles pr on pr.id = m.user_id
  where m.cohort_id = c and m.role = 'participant'
    and (public.has_role(c, 'participant') or public.is_facilitator(c))
    and (not pr.hide_from_ranking or pr.id = auth.uid() or public.is_facilitator(c))
  order by 6 desc, 4 desc
$$;
grant execute on function public.cohort_ranking(uuid) to authenticated;

-- Worldwide ranking of the self-guided programme: nickname and avatar only. Top 50, plus your own place.
create or replace function public.world_ranking()
returns table (place int, user_id uuid, name text, avatar jsonb, points int)
language sql stable security definer set search_path = public as $$
  with r as (
    select pr.id, public.public_name(pr) as name, pr.prefs -> 'avatar' as avatar, public.member_points(pr.id, m.cohort_id) as points
    from memberships m join cohorts c on c.id = m.cohort_id join profiles pr on pr.id = m.user_id
    where c.kind = 'self_guided' and m.role = 'participant' and (not pr.hide_from_ranking or pr.id = auth.uid())),
  ranked as (select row_number() over (order by points desc, name)::int as place, * from r)
  select place, id, name, avatar, points from ranked
  where auth.uid() is not null and (place <= 50 or id = auth.uid())
  order by place
$$;
grant execute on function public.world_ranking() to authenticated;
-- Phone notifications (Web Push): subscriptions, daily reminder time, and a log to avoid duplicates.
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
create policy push_own on public.push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.notification_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  daily boolean not null default true,
  daily_time time not null default '08:00',
  tz text not null default 'Europe/Zurich',
  programme boolean not null default true   -- missions, sessions, new techniques, Vera's messages
);
alter table public.notification_settings enable row level security;
create policy notif_own on public.notification_settings for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.notification_log (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  sent_on date not null,
  primary key (user_id, kind, sent_on)
);
alter table public.notification_log enable row level security;  -- server only

-- People due a daily breathing reminder now (called by the send-reminders function every 15 minutes).
create or replace function public.due_daily_reminders()
returns table (user_id uuid, local_day date)
language sql stable security definer set search_path = public as $$
  select s.user_id, (now() at time zone s.tz)::date
  from notification_settings s
  where s.daily
    and (now() at time zone s.tz)::time >= s.daily_time
    and (now() at time zone s.tz)::time < s.daily_time + interval '15 minutes'
    and not exists (select 1 from breathing_sessions b where b.user_id = s.user_id and b.done_on = (now() at time zone s.tz)::date)
    and not exists (select 1 from notification_log l where l.user_id = s.user_id and l.kind = 'daily' and l.sent_on = (now() at time zone s.tz)::date)
$$;
revoke execute on function public.due_daily_reminders() from public, anon, authenticated;
