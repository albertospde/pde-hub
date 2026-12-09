create table mail_templates (
  key text primary key,
  oggetto text,
  corpo text,
  updated_at timestamptz default now()
);

alter table mail_templates enable row level security;
create policy "authenticated access" on mail_templates
  for all to authenticated using (true);

insert into mail_templates (key, oggetto, corpo) values (
  'anticipo_lancio',
  'Anticipo lancio - richiesta gestione',
  'Buongiorno,

avremmo la necessità di gestire un anticipo lancio per il cliente {cliente} per il titolo iscritto al lancio {lancio} con ean {ean}. Dobbiamo arrivare presso il cliente in anticipo, in quanto deve distribuire le copie sul mercato.

Attendiamo gentile riscontro
Grazie'
);
