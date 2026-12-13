-- One current combat state per authenticated Supabase user.
create table public.combat_states (
  user_id uuid primary key
    references auth.users (id) on delete cascade,
  game_state jsonb not null,
  schema_version smallint not null default 1,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),

  constraint combat_states_game_state_object
    check (pg_catalog.jsonb_typeof(game_state) = 'object'),
  constraint combat_states_schema_version_positive
    check (schema_version > 0)
);

comment on table public.combat_states is
  'Stores one current combat state JSON object for each Supabase Auth user.';

-- Keep updated_at server-controlled for every update.
create function public.set_combat_states_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create trigger set_combat_states_updated_at
before update on public.combat_states
for each row
execute function public.set_combat_states_updated_at();

-- The trigger invokes this function internally; it is not an API function.
revoke all on function public.set_combat_states_updated_at()
  from public, anon, authenticated;

alter table public.combat_states enable row level security;

-- Remove default/broad table ACLs and grant only the client operations in use.
revoke all on table public.combat_states from public, anon, authenticated;
grant select, insert, update on table public.combat_states to authenticated;

create policy "Users can read their own combat state"
  on public.combat_states
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own combat state"
  on public.combat_states
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own combat state"
  on public.combat_states
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
