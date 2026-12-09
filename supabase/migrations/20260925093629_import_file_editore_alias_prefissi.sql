
create table if not exists public.alias_editori (
  alias text primary key,
  editore_nome text not null,
  created_at timestamptz not null default now()
);
alter table public.alias_editori enable row level security;
create policy "solo autenticati" on public.alias_editori for all to authenticated using (true) with check (true);

-- Prefissi EAN (7..10 cifre) → editore_nome dallo storico titoli: aiuta ad abbinare editori con nome ambiguo
create or replace function public.prefissi_ean_editori()
returns table(prefisso text, editore_nome text, n bigint)
language sql stable security definer set search_path = public as $$
  select left(t.ean, l) as prefisso, t.editore_nome, count(*) as n
  from titoli t cross join generate_series(7,10) l
  where t.ean ~ '^97[89][0-9]{10}$' and t.editore_nome is not null
  group by 1, 2;
$$;
revoke all on function public.prefissi_ean_editori() from public, anon;
grant execute on function public.prefissi_ean_editori() to authenticated;
