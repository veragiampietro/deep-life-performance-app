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
