-- Storico prenotazioni per cliente di una o più cedole (usato da BookUp "Da novità a rifornimento"
-- su cedole chiuse). Sostituisce la query REST con embed titoli!inner + filtro titoli.n_cedola, che
-- PostgREST traduce in un LATERAL con LIMIT non appiattibile: scansione di tutta prenotato_clienti → timeout.
create or replace function public.get_prenotato_clienti_cedole(p_cedole text[])
returns table (
  codice_cliente text, nome_cliente text, quantita integer, importato_at timestamptz,
  sconto_occasionale numeric, pagamento_occasionale text, num_ordine_cliente text, titoli jsonb
)
language sql stable security invoker set search_path = public as $$
  select pc.codice_cliente::text, pc.nome_cliente::text, pc.quantita::integer, pc.importato_at::timestamptz,
         pc.sconto_occasionale::numeric, pc.pagamento_occasionale::text, pc.num_ordine_cliente::text,
         jsonb_build_object('ean', t.ean, 'titolo', t.titolo, 'autore', t.autore, 'editore_nome', t.editore_nome, 'n_cedola', t.n_cedola)
  from titoli t
  join prenotato_clienti pc on pc.titolo_id = t.id
  where t.n_cedola = any(p_cedole)
  order by pc.importato_at desc;
$$;
grant execute on function public.get_prenotato_clienti_cedole(text[]) to authenticated;
