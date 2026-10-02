-- Groups table
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  emoji text default '📁',
  color text default '#6366f1',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable RLS
alter table public.groups enable row level security;

-- Policies
create policy "Users can CRUD own groups"
  on public.groups for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Trigger: updated_at
create trigger handle_updated_at
  before update on public.groups
  for each row execute function moddatetime(updated_at);

-- People-Groups many-to-many
create table if not exists public.people_groups (
  person_id uuid not null references public.people(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  primary key (person_id, group_id)
);

-- Enable RLS
alter table public.people_groups enable row level security;

-- Policies
create policy "Users can manage own people_groups"
  on public.people_groups for all
  using (
    exists (
      select 1 from public.people p
      join public.groups g on g.id = people_groups.group_id
      where p.id = people_groups.person_id
      and p.user_id = auth.uid()
      and g.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.people p
      join public.groups g on g.id = people_groups.group_id
      where p.id = people_groups.person_id
      and p.user_id = auth.uid()
      and g.user_id = auth.uid()
    )
  );

-- Indexes
create index if not exists idx_people_groups_person on public.people_groups(person_id);
create index if not exists idx_people_groups_group on public.people_groups(group_id);