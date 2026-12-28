-- NCA shares a Supabase project with another app, so everything it owns starts with nca_.
-- One row per player (a keyed hash of their IP address, never the address itself).
begin;

create table public.nca_history (
  player text primary key check (length(player) between 1 and 64),
  asked jsonb not null default '[]'::jsonb check (jsonb_typeof(asked) = 'array'),
  version integer not null default 1,
  updated_at timestamptz not null default now()
);

comment on table public.nca_history is 'NCA quiz: questions each player has already been asked';

-- Only the server key may touch it. No policies, so public keys see nothing.
alter table public.nca_history enable row level security;
revoke all on public.nca_history from anon, authenticated;
grant select, insert, update, delete on public.nca_history to service_role;

commit;
