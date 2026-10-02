-- Push Subscriptions table (Web Push)
-- id = base64url(sha256(endpoint)) for idempotent upsert
create table if not exists public.push_subscriptions (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable RLS
alter table public.push_subscriptions enable row level security;

-- Policies
create policy "Users can manage own push subscriptions"
  on public.push_subscriptions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Index
create index if not exists idx_push_subscriptions_user_active
  on public.push_subscriptions(user_id) where active = true;

-- Trigger: updated_at
create trigger handle_updated_at
  before update on public.push_subscriptions
  for each row execute function moddatetime(updated_at);