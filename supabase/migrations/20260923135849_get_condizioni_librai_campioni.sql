create or replace function public.get_condizioni_librai_campioni()
returns table(editore_nome text, codice_editore text, eans text[])
language sql stable security definer set search_path = public as $$
  with ed as (
    select distinct on (upper(trim(r.editore_nome))) trim(r.editore_nome) as editore_nome, r.codice_editore
    from ranking_editori r
    where r.editore_nome is not null and r.editore_nome !~ '_R$'
    order by upper(trim(r.editore_nome)), r.id
  ),
  cand as (
    -- 1) novità già in vendita (sicuramente ordinabili)
    select e.editore_nome, n.ean, 1 as prio, n.data_messa_in_vendita::text as ord
      from ed e join titoli_novita n on upper(trim(n.editore)) = upper(e.editore_nome)
     where n.ean ~ '^\d{13}$' and n.data_messa_in_vendita is not null
    union all
    -- 2) titoli GiroManager per nome editore
    select e.editore_nome, t.ean, 2, t.id::text
      from ed e join titoli t on upper(trim(t.editore_nome)) = upper(e.editore_nome)
     where t.ean ~ '^\d{13}$'
    union all
    -- 3) titoli GiroManager per codice editore (fallback marchi senza titoli propri)
    select e.editore_nome, t.ean, 3, t.id::text
      from ed e join titoli t on t.codice_editore = e.codice_editore
     where t.ean ~ '^\d{13}$' and e.codice_editore is not null
  ),
  ranked as (
    select c.editore_nome, c.ean,
           row_number() over (partition by c.editore_nome order by c.prio, c.ord desc) rn
      from (select distinct on (editore_nome, ean) * from cand order by editore_nome, ean, prio) c
  )
  select e.editore_nome, e.codice_editore,
         coalesce(array_agg(r.ean order by r.rn) filter (where r.ean is not null), '{}')
    from ed e left join ranked r on r.editore_nome = e.editore_nome and r.rn <= 4
   group by e.editore_nome, e.codice_editore
   order by e.editore_nome;
$$;
grant execute on function public.get_condizioni_librai_campioni() to authenticated;
