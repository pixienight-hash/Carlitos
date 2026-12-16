-- Carlito private cloud sync.
-- Run once in the Supabase SQL editor of Maria's own project.
-- One row per signed-in user; RLS restricts every row to its owner.

create table if not exists public.carlito_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function public.carlito_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists carlito_state_touch on public.carlito_state;
create trigger carlito_state_touch
  before insert or update on public.carlito_state
  for each row execute function public.carlito_touch_updated_at();

alter table public.carlito_state enable row level security;

-- Signed-in users only; RLS below restricts each row to its owner.
grant select, insert, update on public.carlito_state to authenticated;

drop policy if exists "carlito_state_select_own" on public.carlito_state;
create policy "carlito_state_select_own"
  on public.carlito_state for select
  using (auth.uid() = user_id);

drop policy if exists "carlito_state_insert_own" on public.carlito_state;
create policy "carlito_state_insert_own"
  on public.carlito_state for insert
  with check (auth.uid() = user_id);

drop policy if exists "carlito_state_update_own" on public.carlito_state;
create policy "carlito_state_update_own"
  on public.carlito_state for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
