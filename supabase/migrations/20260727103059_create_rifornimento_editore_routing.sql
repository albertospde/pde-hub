create table if not exists rifornimento_editore_routing (
  editore text primary key,
  account text not null,
  status text not null default 'resolved',
  updated_at timestamptz not null default now()
);
alter table rifornimento_editore_routing enable row level security;
create policy "authenticated read" on rifornimento_editore_routing for select to authenticated using (true);
