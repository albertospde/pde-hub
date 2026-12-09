create or replace function public.get_titoli_obiettivo_nazionale()
returns table(
  titolo_id integer, ean text, titolo text, autore text, editore_nome text, codice_editore text,
  n_cedola text, giro_label text, prezzo numeric, uscita text, formato text,
  obiettivo_nazionale integer, prenotato_nazionale bigint
)
language sql
security invoker
set search_path to 'public'
as $$
  select t.id, t.ean, t.titolo, t.autore, t.editore_nome, t.codice_editore, t.n_cedola, t.giro_label,
    t.prezzo, t.uscita, t.formato, t.obiettivo_assegnato,
    coalesce((select sum(p.quantita) from public.prenotato p where p.titolo_id = t.id), 0)
  from public.titoli t
  where t.obiettivo_assegnato is not null;
$$;
