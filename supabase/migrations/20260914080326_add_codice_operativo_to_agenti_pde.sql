
alter table public.agenti_pde add column if not exists codice_operativo text;
-- Per gli amministratori, il codice realmente usato su RPN/Messaggerie è sempre PP00199
-- (il codice_agente individuale esiste solo perché RPN impone un'utenza univoca per persona)
update public.agenti_pde set codice_operativo = 'PP00199' where ruolo = 'Amministratore';
update public.agenti_pde set codice_operativo = codice_agente where ruolo <> 'Amministratore';
comment on column public.agenti_pde.codice_operativo is 'Codice agente/RPN realmente usato per prenotazioni e visibilità terne. Per gli amministratori è sempre PP00199 (utenza Messaggerie condivisa), diverso dal codice_agente individuale assegnato per obbligo tecnico RPN.';
