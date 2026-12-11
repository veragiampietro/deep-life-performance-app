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
