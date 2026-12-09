create or replace function public.ou_trova_provincia(p_citta text, p_cap text default null)
returns table(sigla text, provincia text, comune text, fonte text)
language plpgsql stable security invoker set search_path = public as $$
declare n text := ou_norm_comune(p_citta); c text := nullif(regexp_replace(coalesce(p_cap,''), '\D', '', 'g'), '');
begin
  -- 1) nome comune (+ CAP per distinguere gli omonimi)
  if n <> '' then
    return query
      select ci.sigla, ci.provincia, ci.nome, 'comune'::text from comuni_italiani ci
      where ci.nomi_norm @> array[n]
      order by (c is not null and ci.cap @> array[c]) desc, ci.codice_istat
      limit case when c is null and (select count(distinct x.sigla) from comuni_italiani x where x.nomi_norm @> array[n]) > 1 then 0 else 1 end;
    if found then return; end if;
  end if;
  -- 2) solo CAP (se appartiene a una sola provincia)
  if c is not null then
    return query
      select min(ci.sigla), min(ci.provincia), string_agg(ci.nome, ', '), 'cap'::text from comuni_italiani ci
      where ci.cap @> array[c] having count(distinct ci.sigla) = 1;
    if found then return; end if;
    -- CAP generici tipo 20100: provincia dal prefisso a 3 cifre
    return query
      select min(ci.sigla), min(ci.provincia), null::text, 'cap-prefisso'::text from comuni_italiani ci, unnest(ci.cap) k
      where left(k,3) = left(c,3) having count(distinct ci.sigla) = 1;
  end if;
end $$;
grant execute on function public.ou_trova_provincia(text, text) to authenticated;
