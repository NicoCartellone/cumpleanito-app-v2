-- Notification Preferences (MVP: global enabled only)
create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  enabled boolean default true,
  days_before int[] default array[7, 1, 0], -- MVP: 7 días, 1 día, mismo día
  updated_at timestamptz default now()
);

-- Enable RLS
alter table public.notification_preferences enable row level security;

-- Policies
create policy "Users can manage own notification preferences"
  on public.notification_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Trigger: updated_at
create trigger handle_updated_at
  before update on public.notification_preferences
  for each row execute function moddatetime(updated_at);

-- Default preferences on profile creation
create or replace function public.handle_new_user_notification_prefs()
returns trigger language plpgsql security definer as $$
begin
  insert into public.notification_preferences (user_id, enabled, days_before)
  values (new.id, true, array[7, 1, 0])
  on conflict (user_id) do nothing;
  return new;
end $$;

drop trigger if exists on_profile_created_notification_prefs on public.profiles;
create trigger on_profile_created_notification_prefs
  after insert on public.profiles
  for each row execute function public.handle_new_user_notification_prefs();