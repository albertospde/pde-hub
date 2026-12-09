create table if not exists public.tmp_diag_log(id bigserial primary key, ts timestamptz default now(), run text, data jsonb);
alter table public.tmp_diag_log enable row level security;
