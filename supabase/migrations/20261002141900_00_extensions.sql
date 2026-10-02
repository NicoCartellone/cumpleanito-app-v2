-- Extensions and helper functions
create extension if not exists "pgcrypto";
create extension if not exists "pg_cron";

-- moddatetime function for updated_at triggers
create or replace function public.moddatetime()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;