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
