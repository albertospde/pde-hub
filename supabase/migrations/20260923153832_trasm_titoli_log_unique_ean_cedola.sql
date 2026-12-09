-- Una riga per EAN+cedola: a ogni (ri)trasmissione si aggiorna la data.
create unique index if not exists trasm_titoli_log_ean_cedola_uniq on public.trasm_titoli_log (ean, cedola_nome);
