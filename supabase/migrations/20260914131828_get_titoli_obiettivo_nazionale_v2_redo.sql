drop function if exists public.get_titoli_obiettivo_nazionale();

create function public.get_titoli_obiettivo_nazionale()
returns table(
  titolo_id integer, ean text, titolo text, autore text, editore_nome text, codice_editore text,
  n_cedola text, giro_label text, prezzo numeric, uscita text, formato text, posizione integer,
  obiettivo_nazionale integer, prenotato_nazionale bigint,
  top_100 boolean, il_triangolo boolean, note_comunicazione text, note text,
  ean_gemello_1 text, ean_gemello_2 text, ean_gemello_3 text
)
language sql
security invoker
set search_path to 'public'
as $$
  select t.id, t.ean, t.titolo, t.autore, t.editore_nome, t.codice_editore, t.n_cedola, t.giro_label,
    t.prezzo, t.uscita, t.formato, t.posizione, t.obiettivo_assegnato,
    coalesce((select sum(p.quantita) from public.prenotato p where p.titolo_id = t.id), 0),
    t.top_100, t.il_triangolo, t.note_comunicazione, t.note,
    t.ean_gemello_1, t.ean_gemello_2, t.ean_gemello_3
  from public.titoli t
  where t.obiettivo_assegnato is not null;
$$;
