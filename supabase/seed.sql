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
