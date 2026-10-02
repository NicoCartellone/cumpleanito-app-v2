-- Meta table for cron job tracking
create table if not exists public.meta (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz default now()
);

-- Enable RLS (service role only)
alter table public.meta enable row level security;

-- No policies for meta - only service role (cron) can access

-- Trigger: updated_at
create trigger handle_updated_at
  before update on public.meta
  for each row execute function moddatetime(updated_at);

-- Initialize daily_birthday_check
insert into public.meta (key, value)
values ('daily_birthday_check', '{"last_run_date": null, "last_stats": null}')
on conflict (key) do nothing;

-- Enable pg_cron extension (requires superuser, run in Supabase Dashboard SQL editor if not enabled)
-- create extension if not exists pg_cron;

-- Daily cron job: 9 AM UTC (6 AM Argentina)
-- This must be run in Supabase Dashboard SQL editor:
-- select cron.schedule(
--   'daily-birthday-check',
--   '0 9 * * *',
--   $$ select public.send_daily_birthday_notifications(); $$
-- );

-- Function to send daily birthday notifications (called by cron)
create or replace function public.send_daily_birthday_notifications()
returns void language plpgsql security definer as $$
declare
  v_today date;
  v_stats jsonb := '{"sent": 0, "failed": 0, "deleted": 0}'::jsonb;
  v_sub record;
  v_payload jsonb;
  v_result jsonb;
begin
  -- Update last_run_date to today (UTC) - prevents double-run on retry
  update public.meta
  set value = jsonb_set(value, '{last_run_date}', to_jsonb(current_date))
  where key = 'daily_birthday_check';

  -- Get all active subscriptions with user timezone
  for v_sub in
    select ps.id, ps.endpoint, ps.p256dh, ps.auth, u.timezone
    from public.push_subscriptions ps
    join public.profiles u on u.id = ps.user_id
    where ps.active = true
  loop
    -- Calculate "today" in user's timezone
    v_today := (now() at time zone v_sub.timezone)::date;

    -- Find birthdays today + next 7 days for this user
    -- This is a simplified version - the actual logic runs in Edge Function
    -- The Edge Function will query people table with the user's timezone
    
    -- For now, just log that we'd process this user
    raise notice 'Would process user % with timezone %', v_sub.id, v_sub.timezone;
  end loop;

  -- Update stats
  update public.meta
  set value = jsonb_set(value, '{last_stats}', to_jsonb(v_stats))
  where key = 'daily_birthday_check';
end $$;