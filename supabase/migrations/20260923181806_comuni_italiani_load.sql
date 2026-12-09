create extension if not exists http with schema extensions;

create or replace function public.ou_norm_comune(s text) returns text
language sql immutable as $$
  select regexp_replace(regexp_replace(
           trim(regexp_replace(
             translate(lower(coalesce(s,'')), 'àáâäèéêëìíîïòóôöùúûüçñ', 'aaaaeeeeiiiioooouuuucn'),
             '[^a-z0-9]+', ' ', 'g')),
         '^(san|santa|santo|sant|s) ', 's '),
         ' (san|santa|santo|sant|s) ', ' s ', 'g');
$$;

with src as (
  select (extensions.http_get('https://raw.githubusercontent.com/matteocontrini/comuni-json/master/comuni.json')).content::jsonb as j
), c as (
  select e from src, jsonb_array_elements(src.j) e
)
insert into public.comuni_italiani (codice_istat, nome, nomi_norm, sigla, provincia, regione, cap)
select e->>'codice', e->>'nome',
       array(select distinct x from (
               select public.ou_norm_comune(e->>'nome') x
               union select public.ou_norm_comune(p) from unnest(string_to_array(e->>'nome','/')) p) t where x <> ''),
       e->>'sigla', e->'provincia'->>'nome', e->'regione'->>'nome',
       array(select jsonb_array_elements_text(e->'cap'))
from c
on conflict (codice_istat) do update set nome=excluded.nome, nomi_norm=excluded.nomi_norm, sigla=excluded.sigla,
  provincia=excluded.provincia, regione=excluded.regione, cap=excluded.cap;

drop extension if exists http;
