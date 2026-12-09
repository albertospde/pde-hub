
-- Canale di fallback per clienti non ancora presenti in prenotato_clienti
-- (raro: normalmente il cliente esiste già con altri editori/canale)
insert into canali (codice, nome)
select 'DA_CLASSIFICARE', 'Da classificare (editori new entry)'
where not exists (select 1 from canali where codice = 'DA_CLASSIFICARE');

-- Specchia ogni titolo manuale nella tabella "titoli" di GiroManager, così
-- ottiene un id reale utilizzabile da prenotato_clienti.titolo_id — questo
-- fa apparire i titoli new entry nel Fine Giro di GiroManager senza
-- toccare il codice React (che già legge titoli/prenotato_clienti).
create or replace function public._sync_titolo_manuale_to_titoli()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare
  v_id integer;
begin
  select id into v_id from titoli where ean = NEW.ean and n_cedola = NEW.n_cedola limit 1;
  if v_id is null then
    insert into titoli (ean, titolo, autore, codice_editore, editore_nome, prezzo, n_cedola, giro_label, note)
    values (NEW.ean, NEW.titolo, NEW.autore, NEW.editore_codice, NEW.editore_nome, NEW.prezzo, NEW.n_cedola, NEW.giro_label, 'Editore new entry (inserito da BookUp)');
  else
    update titoli set titolo = NEW.titolo, autore = NEW.autore, editore_nome = NEW.editore_nome,
      prezzo = NEW.prezzo, updated_at = now()
    where id = v_id;
  end if;
  return NEW;
end;
$$;

drop trigger if exists trg_sync_titolo_manuale on titoli_manuali;
create trigger trg_sync_titolo_manuale
  after insert or update on titoli_manuali
  for each row execute function public._sync_titolo_manuale_to_titoli();

-- Specchia ogni prenotazione manuale in prenotato_clienti (stessa tabella
-- che GiroManager legge per il Fine Giro), deducendo il canale dal cliente
-- stesso (già noto da altri editori) o, se non trovato, dal canale di
-- fallback "Da classificare".
create or replace function public._sync_prenotazione_manuale_to_prenotato()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare
  v_titolo_id integer;
  v_canale_id integer;
  v_row_id integer;
begin
  select id into v_titolo_id from titoli where ean = NEW.ean and n_cedola = NEW.n_cedola limit 1;
  if v_titolo_id is null then
    return NEW; -- il titolo manuale non è (ancora) specchiato in titoli: niente da fare
  end if;

  select canale_id into v_canale_id from prenotato_clienti
    where codice_cliente = NEW.codice_cliente and canale_id is not null limit 1;
  if v_canale_id is null then
    select id into v_canale_id from canali where codice = 'DA_CLASSIFICARE' limit 1;
  end if;

  select id into v_row_id from prenotato_clienti
    where codice_cliente = NEW.codice_cliente and titolo_id = v_titolo_id and canale_id = v_canale_id limit 1;

  if v_row_id is null then
    insert into prenotato_clienti (codice_cliente, nome_cliente, canale_id, quantita, titolo_id, sconto_occasionale, pagamento_occasionale, num_ordine_cliente, importato_at)
    values (NEW.codice_cliente, NEW.codice_cliente, v_canale_id, NEW.quantita, v_titolo_id, NEW.sconto_occasionale, NEW.pagamento_occasionale, NEW.numero_ordine_cliente, now());
  else
    update prenotato_clienti set quantita = NEW.quantita, sconto_occasionale = NEW.sconto_occasionale,
      pagamento_occasionale = NEW.pagamento_occasionale, num_ordine_cliente = NEW.numero_ordine_cliente, importato_at = now()
    where id = v_row_id;
  end if;
  return NEW;
end;
$$;

drop trigger if exists trg_sync_pren_manuale on prenotazioni_manuali;
create trigger trg_sync_pren_manuale
  after insert or update on prenotazioni_manuali
  for each row execute function public._sync_prenotazione_manuale_to_prenotato();
