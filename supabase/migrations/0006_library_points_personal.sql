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
