create or replace function fn_notifica_novita_fuori_lancio()
returns trigger as $$
begin
  update novita_fuori_lancio
  set stato = 'notificato',
      lancio_id = new.id
  where ean = new.ean
    and stato = 'da_gestire';
  return new;
end;
$$ language plpgsql;

create trigger trg_notifica_novita_fuori_lancio
after insert or update of ean on lanci_settimanali
for each row execute function fn_notifica_novita_fuori_lancio();
