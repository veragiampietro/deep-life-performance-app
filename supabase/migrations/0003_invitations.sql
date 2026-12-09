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
