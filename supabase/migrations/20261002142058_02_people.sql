-- People table (birthday persons)
create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  birth_day int not null check (birth_day between 1 and 31),
  birth_month int not null check (birth_month between 1 and 12),
  birth_year int, -- opcional, para edad exacta
  photo_url text,
  relationship_type text check (relationship_type in ('family','friend','work','acquaintance','partner','other')),
  whatsapp text,
  instagram text,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable RLS
alter table public.people enable row level security;

-- Policies
create policy "Users can CRUD own people"
  on public.people for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Trigger: updated_at
create trigger handle_updated_at
  before update on public.people
  for each row execute function moddatetime(updated_at);

-- Indexes for query performance
create index if not exists idx_people_user_birthday on public.people(user_id, birth_month, birth_day);
create index if not exists idx_people_user_relationship on public.people(user_id, relationship_type);