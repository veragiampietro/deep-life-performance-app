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
