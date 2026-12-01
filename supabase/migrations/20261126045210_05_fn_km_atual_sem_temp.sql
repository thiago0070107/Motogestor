-- Correção: fn_km_atual sem tabela temporária (funções STABLE não podem criar tabelas).
create or replace function public.fn_km_atual(p_moto_id uuid)
returns table (km integer, km_por_dia numeric, ultima_leitura_data date, ultima_leitura_km integer, dias_sem_atualizar integer, fonte text)
language sql stable security invoker set search_path = '' as $$
  with hoje as (select public.fn_hoje() as d),
  leituras as (
    select l.data, l.km from public.leituras_odometro l where l.moto_id = p_moto_id
    union all
    select m.data, m.km from public.manutencoes m where m.moto_id = p_moto_id and m.km > 0
  ),
  ultima as (select data, km from leituras order by data desc, km desc limit 1),
  primeira as (select data, km from leituras, hoje where data >= hoje.d - 120 order by data asc, km asc limit 1),
  media_leit as (
    select case when u.data - p.data >= 3 and u.km > p.km then (u.km - p.km)::numeric / (u.data - p.data) end as v
    from ultima u, primeira p
  ),
  media_comb as (
    select sum(a.km_rodados)::numeric / greatest(7, (select d from hoje) - min(a.data) + 1) as v
    from public.abastecimentos a, hoje
    where a.moto_id = p_moto_id and a.km_rodados > 0 and a.data >= hoje.d - 30
  ),
  kmdia as (select coalesce((select v from media_leit), (select v from media_comb)) as v),
  comb_depois as (
    select coalesce(sum(a.km_rodados), 0)::int as v
    from public.abastecimentos a, ultima u where a.moto_id = p_moto_id and a.data > u.data
  ),
  calc as (
    select u.data, u.km, (select d from hoje) - u.data as dias, k.v as kmdia, c.v as comb,
           (select max(km) from leituras) as maxkm
    from ultima u, kmdia k, comb_depois c
  )
  select greatest(c.maxkm, c.km + case when c.comb > 0 then c.comb when c.kmdia is not null and c.dias > 0 then round(c.kmdia * c.dias)::int else 0 end),
         round(c.kmdia, 1), c.data, c.km, c.dias,
         case when c.comb > 0 then 'abastecimentos' when c.kmdia is not null and c.dias > 0 then 'media' else 'odometro' end
  from calc c
  union all
  select null, null, null, null, null, 'sem_leitura' where not exists (select 1 from leituras)
$$;
revoke all on function public.fn_km_atual(uuid) from public, anon;
grant execute on function public.fn_km_atual(uuid) to authenticated;
