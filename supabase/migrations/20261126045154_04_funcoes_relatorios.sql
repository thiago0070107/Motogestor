-- Funções de cálculo (SECURITY INVOKER: respeitam o RLS e só enxergam os dados de quem chama).

create or replace function public.fn_hoje()
returns date language sql stable security invoker set search_path = '' as $$
  select coalesce((select (now() at time zone p.fuso_horario)::date from public.perfis p where p.id = (select auth.uid())), current_date);
$$;

-- Resumo diário: ganhos, gastos (com despesas fixas e manutenções rateadas por dia) e lucro
create or replace function public.fn_resumo_diario(p_inicio date, p_fim date)
returns table (
  data date, ganhos numeric, despesas_dia numeric, combustivel numeric,
  manutencao numeric, fixas numeric, gastos numeric, lucro numeric
)
language sql stable security invoker set search_path = '' as $$
  with uid as (select (select auth.uid()) as id),
  lim as (select p_inicio as ini, least(p_fim, public.fn_hoje()) as fim),
  dias as (select d::date as data from lim, generate_series(lim.ini, lim.fim, interval '1 day') d),
  g as (select x.data, sum(x.valor) v from public.ganhos x, uid, lim where x.user_id = uid.id and x.data between lim.ini and lim.fim group by x.data),
  dp as (select x.data, sum(x.valor) v from public.despesas x, uid, lim where x.user_id = uid.id and x.data between lim.ini and lim.fim group by x.data),
  ab as (select x.data, sum(x.valor) v from public.abastecimentos x, uid, lim where x.user_id = uid.id and x.data between lim.ini and lim.fim group by x.data),
  mt as (
    select (m.data + i)::date as data, sum(m.valor / m.rateio_dias) v
    from public.manutencoes m cross join uid cross join lim
    cross join lateral generate_series(0, m.rateio_dias - 1) i
    where m.user_id = uid.id and m.valor > 0 and (m.data + i) between lim.ini and lim.fim
    group by 1
  ),
  fx as (
    select d::date as data,
           sum(case when f.frequencia = 'semanal' then f.valor / 7
                    else f.valor / extract(day from (date_trunc('month', d) + interval '1 month - 1 day'))::numeric end) v
    from public.despesas_fixas f cross join uid cross join lim
    cross join lateral generate_series(greatest(f.inicio, lim.ini), least(coalesce(f.fim, lim.fim), lim.fim), interval '1 day') d
    where f.user_id = uid.id
    group by 1
  )
  select dias.data,
         round(coalesce(g.v, 0), 2),
         round(coalesce(dp.v, 0), 2),
         round(coalesce(ab.v, 0), 2),
         round(coalesce(mt.v, 0), 2),
         round(coalesce(fx.v, 0), 2),
         round(coalesce(dp.v, 0) + coalesce(ab.v, 0) + coalesce(mt.v, 0) + coalesce(fx.v, 0), 2),
         round(coalesce(g.v, 0) - (coalesce(dp.v, 0) + coalesce(ab.v, 0) + coalesce(mt.v, 0) + coalesce(fx.v, 0)), 2)
  from dias
  left join g  on g.data  = dias.data
  left join dp on dp.data = dias.data
  left join ab on ab.data = dias.data
  left join mt on mt.data = dias.data
  left join fx on fx.data = dias.data
  order by dias.data;
$$;

-- Resumo agrupado por dia, semana (seg–dom) ou mês
create or replace function public.fn_resumo_periodo(p_periodo text, p_inicio date, p_fim date)
returns table (
  periodo_inicio date, dias integer, ganhos numeric, despesas_dia numeric, combustivel numeric,
  manutencao numeric, fixas numeric, gastos numeric, lucro numeric
)
language sql stable security invoker set search_path = '' as $$
  select case p_periodo
           when 'semana' then date_trunc('week', r.data)::date
           when 'mes' then date_trunc('month', r.data)::date
           else r.data end as periodo_inicio,
         count(*)::int,
         sum(r.ganhos), sum(r.despesas_dia), sum(r.combustivel), sum(r.manutencao), sum(r.fixas), sum(r.gastos), sum(r.lucro)
  from public.fn_resumo_diario(p_inicio, p_fim) r
  group by 1
  order by 1;
$$;

-- Para onde foi o dinheiro (gastos por categoria, com rateios)
create or replace function public.fn_gastos_por_categoria(p_inicio date, p_fim date)
returns table (categoria text, icone text, valor numeric)
language sql stable security invoker set search_path = '' as $$
  with uid as (select (select auth.uid()) as id),
  lim as (select p_inicio as ini, least(p_fim, public.fn_hoje()) as fim),
  itens as (
    select c.nome, c.icone, d.valor
    from public.despesas d join public.categorias_despesa c on c.id = d.categoria_id, uid, lim
    where d.user_id = uid.id and d.data between lim.ini and lim.fim
    union all
    select c.nome, c.icone,
           case when f.frequencia = 'semanal' then f.valor / 7
                else f.valor / extract(day from (date_trunc('month', dd) + interval '1 month - 1 day'))::numeric end
    from public.despesas_fixas f join public.categorias_despesa c on c.id = f.categoria_id
    cross join uid cross join lim
    cross join lateral generate_series(greatest(f.inicio, lim.ini), least(coalesce(f.fim, lim.fim), lim.fim), interval '1 day') dd
    where f.user_id = uid.id
    union all
    select 'Gasolina', 'fuel', a.valor from public.abastecimentos a, uid, lim
    where a.user_id = uid.id and a.data between lim.ini and lim.fim
    union all
    select 'Manutenção', 'wrench', m.valor / m.rateio_dias
    from public.manutencoes m cross join uid cross join lim cross join lateral generate_series(0, m.rateio_dias - 1) i
    where m.user_id = uid.id and m.valor > 0 and (m.data + i) between lim.ini and lim.fim
  )
  select nome, min(icone), round(sum(valor), 2) from itens group by nome having sum(valor) > 0 order by 3 desc;
$$;

-- Km atual estimado de uma moto (versão final; ver também a migração 05)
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

-- Situação de cada peça (aprende o intervalo com o histórico de trocas)
create or replace function public.fn_status_pecas(p_moto_id uuid)
returns table (
  peca_id text, peca text, icone text, modo public.modo_intervalo, intervalo_km integer, fonte_intervalo text,
  media_km integer, media_dias integer, custo_medio numeric, trocas integer,
  ultima_troca_km integer, ultima_troca_data date, km_rodados integer, km_restantes integer, dias_restantes integer,
  status text
)
language sql stable security invoker set search_path = '' as $$
  with km as (select * from public.fn_km_atual(p_moto_id)),
  hist as (
    select m.peca_id, m.km, m.data, m.valor,
           m.km - lag(m.km) over w as dif_km,
           m.data - lag(m.data) over w as dif_dias
    from public.manutencoes m
    where m.moto_id = p_moto_id and m.km > 0
    window w as (partition by m.peca_id order by m.km)
  ),
  agg as (
    select h.peca_id,
           round(avg(h.dif_km) filter (where h.dif_km > 50))::int as media_km,
           round(avg(h.dif_dias) filter (where h.dif_km > 50))::int as media_dias,
           round(avg(h.valor) filter (where h.valor > 0), 2) as custo_medio,
           count(*)::int as trocas,
           max(h.km) as ultima_km,
           (array_agg(h.data order by h.km desc))[1] as ultima_data
    from hist h group by h.peca_id
  ),
  base as (
    select p.id, p.nome, p.icone, p.intervalo_km_padrao, p.por_desgaste, p.ordem,
           coalesce(ip.modo, case when p.por_desgaste then 'desgaste'::public.modo_intervalo else 'auto' end) as modo,
           ip.intervalo_km as km_fixo, a.*
    from public.pecas p
    left join public.intervalos_peca ip on ip.peca_id = p.id and ip.moto_id = p_moto_id
    left join agg a on a.peca_id = p.id
    where p.intervalo_km_padrao is not null
  ),
  calc as (
    select b.*,
           case when b.modo = 'fixo' and b.km_fixo > 0 then b.km_fixo when b.media_km is not null then b.media_km else b.intervalo_km_padrao end as intervalo,
           case when b.modo = 'fixo' and b.km_fixo > 0 then 'fixo' when b.media_km is not null then 'media' else 'padrao' end as fonte,
           (select km.km from km) - b.ultima_km as usados,
           (select km.km_por_dia from km) as kmdia
    from base b
  )
  select c.id, c.nome, c.icone, c.modo, c.intervalo, c.fonte,
         c.media_km, c.media_dias, c.custo_medio, coalesce(c.trocas, 0),
         c.ultima_km, c.ultima_data, c.usados,
         c.intervalo - c.usados,
         case when c.kmdia > 0 and c.usados is not null then greatest(0, round((c.intervalo - c.usados) / c.kmdia))::int end,
         case when c.ultima_km is null or c.usados is null then 'sem_registro'
              when c.intervalo - c.usados <= 0 then 'vencido'
              when c.intervalo - c.usados <= greatest(c.intervalo * 0.15, 200) then 'perto'
              else 'em_dia' end
  from calc c
  order by c.ordem;
$$;

revoke all on function public.fn_hoje(), public.fn_resumo_diario(date, date), public.fn_resumo_periodo(text, date, date),
  public.fn_gastos_por_categoria(date, date), public.fn_km_atual(uuid), public.fn_status_pecas(uuid) from public, anon;
grant execute on function public.fn_hoje(), public.fn_resumo_diario(date, date), public.fn_resumo_periodo(text, date, date),
  public.fn_gastos_por_categoria(date, date), public.fn_km_atual(uuid), public.fn_status_pecas(uuid) to authenticated;
