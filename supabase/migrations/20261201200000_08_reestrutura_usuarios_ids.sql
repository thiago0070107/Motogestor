-- =====================================================================
-- 08 · Reestruturação do banco
--   • Tabela "usuarios" no lugar de "perfis" (id sequencial + e-mail).
--   • IDs sequenciais (1, 2, 3...) em todas as tabelas do app.
--   • O código grande (UUID) fica só na coluna "sync_id", no fim da tabela:
--     o app gera esse código no celular para funcionar offline sem duplicar.
--   • Remove colunas que o app não usa.
-- Recria as tabelas do zero (os dados anteriores eram de teste).
-- Login e senha continuam no Supabase Auth (esquema auth).
-- =====================================================================

-- ---------- 1. Remove a estrutura antiga ----------
drop trigger if exists trg_auth_novo_usuario on auth.users;

drop table if exists public.intervalos_peca, public.manutencoes, public.leituras_odometro,
  public.abastecimentos, public.despesas_fixas, public.despesas, public.ganhos, public.motos,
  public.perfis, public.pecas, public.categorias_despesa, public.aplicativos cascade;

drop function if exists public.fn_novo_usuario(), public.fn_moto_inicial(),
  public.fn_definir_moto_principal(uuid), public.fn_km_atual(uuid), public.fn_status_pecas(uuid),
  public.fn_gastos_por_categoria(date, date), public.fn_resumo_periodo(text, date, date),
  public.fn_resumo_diario(date, date), public.fn_hoje() cascade;

drop type if exists public.origem_leitura, public.tipo_categoria;

-- ---------- 2. Catálogos (IDs curtos e legíveis: 'ifood', 'oleo'...) ----------
create table public.aplicativos (
  id    text primary key check (id ~ '^[a-z0-9_]+$'),
  nome  text not null unique
);
comment on table public.aplicativos is 'Aplicativos de entrega.';

create table public.categorias_despesa (
  id    text primary key check (id ~ '^[a-z0-9_]+$'),
  nome  text not null,
  tipo  text not null check (tipo in ('diaria', 'fixa')),
  unique (nome, tipo)
);
comment on table public.categorias_despesa is 'Categorias de despesas do dia e fixas (semanais/mensais).';

create table public.pecas (
  id                   text primary key check (id ~ '^[a-z0-9_]+$'),
  nome                 text not null unique,
  intervalo_km_padrao  integer check (intervalo_km_padrao is null or intervalo_km_padrao > 0),
  por_desgaste         boolean not null default false,
  ordem                smallint not null default 0
);
comment on table public.pecas is 'Peças e serviços de manutenção com intervalo de referência.';

insert into public.aplicativos (id, nome) values
  ('ifood', 'iFood'), ('99_entrega', '99 Entrega'), ('uber_flash', 'Uber Flash'), ('lalamove', 'Lalamove'),
  ('mercado_livre', 'Mercado Livre'), ('keeta', 'Keeta'), ('particular', 'Particular');

insert into public.categorias_despesa (id, nome, tipo) values
  ('alimentacao', 'Alimentação', 'diaria'), ('lavagem', 'Lavagem', 'diaria'), ('estacionamento', 'Estacionamento', 'diaria'),
  ('recarga_celular', 'Recarga celular', 'diaria'), ('pedagio', 'Pedágio', 'diaria'), ('multa', 'Multa', 'diaria'), ('outros', 'Outros', 'diaria'),
  ('parcela_moto', 'Parcela da moto', 'fixa'), ('aluguel_moto', 'Aluguel da moto', 'fixa'), ('seguro', 'Seguro', 'fixa'),
  ('plano_celular', 'Plano de celular', 'fixa'), ('bag_bau', 'Bag/Baú', 'fixa'), ('mei_impostos', 'MEI/Impostos', 'fixa'), ('outros_fixos', 'Outros fixos', 'fixa');

insert into public.pecas (id, nome, intervalo_km_padrao, por_desgaste, ordem) values
  ('oleo', 'Troca de Óleo', 2000, false, 1), ('filtro_oleo', 'Filtro de Óleo', 4000, false, 2),
  ('vela', 'Vela de Ignição', 8000, false, 3), ('filtro_ar', 'Filtro de Ar', 10000, false, 4),
  ('corrente', 'Kit Relação', 20000, false, 5), ('pastilhas', 'Pastilhas de Freio', 12000, true, 6),
  ('revisao', 'Revisão Geral', 5000, false, 7), ('pneu_dianteiro', 'Pneu Dianteiro', 20000, true, 8),
  ('pneu_traseiro', 'Pneu Traseiro', 12000, true, 9), ('fluido_freio', 'Fluido de Freio', 15000, false, 10),
  ('rolamento', 'Rolamento de Roda', 25000, false, 11), ('amortecedor', 'Amortecedor Traseiro', 30000, false, 12),
  ('outro', 'Outro serviço', null, false, 13);

-- ---------- 3. Usuários ----------
create table public.usuarios (
  id             bigint generated always as identity primary key,
  nome           text not null check (char_length(nome) between 1 and 120),
  email          text not null,
  fuso_horario   text not null default 'America/Sao_Paulo',
  meta_diaria    numeric(10,2) not null default 300  check (meta_diaria  >= 0),
  meta_semanal   numeric(10,2) not null default 1800 check (meta_semanal >= 0),
  meta_mensal    numeric(10,2) not null default 7000 check (meta_mensal  >= 0),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  auth_id        uuid not null unique references auth.users (id) on delete cascade
);
comment on table public.usuarios is 'Motoboys cadastrados. A senha fica protegida no Supabase Auth (auth_id liga as duas).';

-- id do usuário logado (usado nos valores padrão e nas regras de acesso)
create or replace function public.fn_meu_id()
returns bigint language sql stable security definer set search_path = '' as $$
  select id from public.usuarios where auth_id = (select auth.uid());
$$;
revoke all on function public.fn_meu_id() from public, anon;
grant execute on function public.fn_meu_id() to authenticated;

-- ---------- 4. Tabelas do dia a dia ----------
-- Padrão: id sequencial primeiro; user_id → usuarios; sync_id (UUID do aparelho) por último.
create table public.motos (
  id             bigint generated always as identity primary key,
  user_id        bigint not null default public.fn_meu_id() references public.usuarios (id) on delete cascade,
  apelido        text not null default 'Minha moto' check (char_length(apelido) between 1 and 60),
  modelo         text check (char_length(modelo) <= 60),
  placa          text check (placa is null or placa ~ '^[A-Z]{3}-?[0-9][A-Z0-9][0-9]{2}$'),
  principal      boolean not null default false,
  ativa          boolean not null default true,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  sync_id        uuid not null unique default gen_random_uuid(),
  unique (id, user_id)
);
create unique index ux_motos_principal on public.motos (user_id) where principal;
create index ix_motos_user on public.motos (user_id);
comment on table public.motos is 'Motos do usuário. Apenas uma pode ser a principal.';

create table public.ganhos (
  id             bigint generated always as identity primary key,
  user_id        bigint not null default public.fn_meu_id() references public.usuarios (id) on delete cascade,
  aplicativo_id  text not null references public.aplicativos (id),
  data           date not null,
  valor          numeric(10,2) not null check (valor > 0),
  observacao     text check (char_length(observacao) <= 200),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  sync_id        uuid not null unique default gen_random_uuid()
);
create index ix_ganhos_user_data on public.ganhos (user_id, data desc);
create index ix_ganhos_aplicativo on public.ganhos (aplicativo_id);

create table public.despesas (
  id             bigint generated always as identity primary key,
  user_id        bigint not null default public.fn_meu_id() references public.usuarios (id) on delete cascade,
  categoria_id   text not null references public.categorias_despesa (id),
  data           date not null,
  valor          numeric(10,2) not null check (valor > 0),
  observacao     text check (char_length(observacao) <= 200),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  sync_id        uuid not null unique default gen_random_uuid()
);
create index ix_despesas_user_data on public.despesas (user_id, data desc);
create index ix_despesas_categoria on public.despesas (categoria_id);

create table public.despesas_fixas (
  id             bigint generated always as identity primary key,
  user_id        bigint not null default public.fn_meu_id() references public.usuarios (id) on delete cascade,
  categoria_id   text not null references public.categorias_despesa (id),
  frequencia     public.frequencia_fixa not null,
  valor          numeric(10,2) not null check (valor > 0),
  inicio         date not null,
  fim            date,
  observacao     text check (char_length(observacao) <= 200),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  sync_id        uuid not null unique default gen_random_uuid(),
  check (fim is null or fim >= inicio)
);
create index ix_despesas_fixas_user on public.despesas_fixas (user_id, inicio);
create index ix_despesas_fixas_categoria on public.despesas_fixas (categoria_id);

create table public.abastecimentos (
  id             bigint generated always as identity primary key,
  user_id        bigint not null default public.fn_meu_id() references public.usuarios (id) on delete cascade,
  moto_id        bigint not null,
  data           date not null,
  litros         numeric(6,2) check (litros is null or litros > 0),
  valor          numeric(10,2) not null check (valor > 0),
  km_rodados     integer check (km_rodados is null or km_rodados > 0),
  preco_litro    numeric(8,3) generated always as (case when litros > 0 then round(valor / litros, 3) end) stored,
  consumo_km_l   numeric(6,2) generated always as (case when litros > 0 and km_rodados > 0 then round(km_rodados / litros, 2) end) stored,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  moto_sync_id   uuid not null,
  sync_id        uuid not null unique default gen_random_uuid(),
  foreign key (moto_id, user_id) references public.motos (id, user_id) on delete cascade
);
create index ix_abastecimentos_user_data on public.abastecimentos (user_id, data desc);
create index ix_abastecimentos_moto on public.abastecimentos (moto_id, user_id, data);

create table public.leituras_odometro (
  id             bigint generated always as identity primary key,
  user_id        bigint not null default public.fn_meu_id() references public.usuarios (id) on delete cascade,
  moto_id        bigint not null,
  data           date not null,
  km             integer not null check (km >= 0),
  criado_em      timestamptz not null default now(),
  moto_sync_id   uuid not null,
  sync_id        uuid not null unique default gen_random_uuid(),
  foreign key (moto_id, user_id) references public.motos (id, user_id) on delete cascade
);
create index ix_leituras_moto on public.leituras_odometro (moto_id, user_id, data desc);
create index ix_leituras_user on public.leituras_odometro (user_id);

create table public.manutencoes (
  id             bigint generated always as identity primary key,
  user_id        bigint not null default public.fn_meu_id() references public.usuarios (id) on delete cascade,
  moto_id        bigint not null,
  peca_id        text not null references public.pecas (id),
  data           date not null,
  km             integer not null check (km >= 0),
  valor          numeric(10,2) not null default 0 check (valor >= 0),
  rateio_dias    smallint not null default 1 check (rateio_dias between 1 and 365),
  observacao     text check (char_length(observacao) <= 200),
  foto_path      text check (foto_path is null or foto_path ~ '^[0-9a-f-]{36}/'),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  moto_sync_id   uuid not null,
  sync_id        uuid not null unique default gen_random_uuid(),
  foreign key (moto_id, user_id) references public.motos (id, user_id) on delete cascade
);
create index ix_manutencoes_user_data on public.manutencoes (user_id, data desc);
create index ix_manutencoes_moto_peca on public.manutencoes (moto_id, user_id, peca_id, km);
create index ix_manutencoes_peca on public.manutencoes (peca_id);
comment on column public.manutencoes.rateio_dias is 'Em quantos dias o custo é dividido no lucro diário.';
comment on column public.manutencoes.foto_path is 'Foto do odômetro no bucket "odometros" ({auth_id}/{arquivo}).';

create table public.intervalos_peca (
  id             bigint generated always as identity primary key,
  user_id        bigint not null default public.fn_meu_id() references public.usuarios (id) on delete cascade,
  moto_id        bigint not null,
  peca_id        text not null references public.pecas (id),
  modo           public.modo_intervalo not null default 'auto',
  intervalo_km   integer check (intervalo_km is null or intervalo_km > 0),
  atualizado_em  timestamptz not null default now(),
  moto_sync_id   uuid not null,
  unique (moto_id, peca_id),
  unique (moto_sync_id, peca_id),
  foreign key (moto_id, user_id) references public.motos (id, user_id) on delete cascade,
  check (modo <> 'fixo' or intervalo_km is not null)
);
create index ix_intervalos_user on public.intervalos_peca (user_id);
create index ix_intervalos_moto_user on public.intervalos_peca (moto_id, user_id);
create index ix_intervalos_peca on public.intervalos_peca (peca_id);
comment on table public.intervalos_peca is 'Intervalo de troca escolhido pelo usuário para cada peça de cada moto.';

-- ---------- 5. Gatilhos ----------
-- atualizado_em automático
do $$
declare t text;
begin
  foreach t in array array['usuarios','motos','ganhos','despesas','despesas_fixas','abastecimentos','manutencoes','intervalos_peca']
  loop
    execute format('create trigger trg_%s_atualizado_em before update on public.%I for each row execute function public.fn_set_atualizado_em()', t, t);
  end loop;
end $$;

-- O app envia o código da moto (moto_sync_id); o banco preenche o moto_id sequencial
create or replace function public.fn_resolver_moto()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.moto_sync_id is distinct from old.moto_sync_id then
    select m.id into new.moto_id from public.motos m where m.sync_id = new.moto_sync_id and m.user_id = new.user_id;
    if new.moto_id is null then raise exception 'Moto não encontrada'; end if;
  end if;
  return new;
end;
$$;
do $$
declare t text;
begin
  foreach t in array array['abastecimentos','leituras_odometro','manutencoes','intervalos_peca']
  loop
    execute format('create trigger trg_%s_resolver_moto before insert or update on public.%I for each row execute function public.fn_resolver_moto()', t, t);
  end loop;
end $$;

-- Novo cadastro no Auth → cria o usuário e a primeira moto
create or replace function public.fn_novo_usuario()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_id bigint;
begin
  insert into public.usuarios (auth_id, email, nome)
  values (new.id, new.email, coalesce(nullif(trim(new.raw_user_meta_data ->> 'nome'), ''), split_part(new.email, '@', 1)))
  on conflict (auth_id) do nothing
  returning id into v_id;
  if v_id is not null then
    insert into public.motos (user_id, apelido, principal) values (v_id, 'Minha moto', true);
  end if;
  return new;
end;
$$;
revoke all on function public.fn_novo_usuario() from public, anon, authenticated;
create trigger trg_auth_novo_usuario after insert on auth.users
  for each row execute function public.fn_novo_usuario();

-- E-mail trocado no Auth → atualiza na tabela usuarios
create or replace function public.fn_sincronizar_email()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.usuarios set email = new.email where auth_id = new.id;
  return new;
end;
$$;
revoke all on function public.fn_sincronizar_email() from public, anon, authenticated;
drop trigger if exists trg_auth_email on auth.users;
create trigger trg_auth_email after update of email on auth.users
  for each row when (new.email is distinct from old.email) execute function public.fn_sincronizar_email();

-- ---------- 6. Regras de acesso (RLS) ----------
alter table public.aplicativos enable row level security;
alter table public.categorias_despesa enable row level security;
alter table public.pecas enable row level security;
create policy "leitura publica" on public.aplicativos for select to anon, authenticated using (true);
create policy "leitura publica" on public.categorias_despesa for select to anon, authenticated using (true);
create policy "leitura publica" on public.pecas for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.aplicativos, public.categorias_despesa, public.pecas from anon, authenticated;

alter table public.usuarios enable row level security;
create policy "ver meus dados" on public.usuarios for select to authenticated using ((select auth.uid()) = auth_id);
create policy "editar meus dados" on public.usuarios for update to authenticated using ((select auth.uid()) = auth_id) with check ((select auth.uid()) = auth_id);
revoke all on public.usuarios from anon, authenticated;
grant select on public.usuarios to authenticated;
grant update (nome, fuso_horario, meta_diaria, meta_semanal, meta_mensal) on public.usuarios to authenticated;

do $$
declare t text;
begin
  foreach t in array array['motos','ganhos','despesas','despesas_fixas','abastecimentos','leituras_odometro','manutencoes','intervalos_peca']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "ver meus registros" on public.%I for select to authenticated using (user_id = (select public.fn_meu_id()))', t);
    execute format('create policy "criar meus registros" on public.%I for insert to authenticated with check (user_id = (select public.fn_meu_id()))', t);
    execute format('create policy "editar meus registros" on public.%I for update to authenticated using (user_id = (select public.fn_meu_id())) with check (user_id = (select public.fn_meu_id()))', t);
    execute format('create policy "apagar meus registros" on public.%I for delete to authenticated using (user_id = (select public.fn_meu_id()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke truncate on public.%I from authenticated', t);
  end loop;
end $$;

-- ---------- 7. Funções ----------
-- Trocar a moto principal (o app informa o sync_id da moto)
create or replace function public.fn_definir_moto_principal(p_moto_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
declare v_id bigint;
begin
  select id into v_id from public.motos where sync_id = p_moto_id and user_id = (select public.fn_meu_id());
  if v_id is null then raise exception 'Moto não encontrada'; end if;
  update public.motos set principal = false where user_id = (select public.fn_meu_id()) and principal and id <> v_id;
  update public.motos set principal = true, ativa = true where id = v_id;
end;
$$;

create or replace function public.fn_hoje()
returns date language sql stable security invoker set search_path = '' as $$
  select coalesce((select (now() at time zone u.fuso_horario)::date from public.usuarios u where u.auth_id = (select auth.uid())), current_date);
$$;

-- Resumo diário: ganhos, gastos (fixas e manutenções rateadas por dia) e lucro
create or replace function public.fn_resumo_diario(p_inicio date, p_fim date)
returns table (
  data date, ganhos numeric, despesas_dia numeric, combustivel numeric,
  manutencao numeric, fixas numeric, gastos numeric, lucro numeric
)
language sql stable security invoker set search_path = '' as $$
  with eu as (select public.fn_meu_id() as id),
  lim as (select p_inicio as ini, least(p_fim, public.fn_hoje()) as fim),
  dias as (select d::date as data from lim, generate_series(lim.ini, lim.fim, interval '1 day') d),
  g as (select x.data, sum(x.valor) v from public.ganhos x, eu, lim where x.user_id = eu.id and x.data between lim.ini and lim.fim group by x.data),
  dp as (select x.data, sum(x.valor) v from public.despesas x, eu, lim where x.user_id = eu.id and x.data between lim.ini and lim.fim group by x.data),
  ab as (select x.data, sum(x.valor) v from public.abastecimentos x, eu, lim where x.user_id = eu.id and x.data between lim.ini and lim.fim group by x.data),
  mt as (
    select (m.data + i)::date as data, sum(m.valor / m.rateio_dias) v
    from public.manutencoes m cross join eu cross join lim
    cross join lateral generate_series(0, m.rateio_dias - 1) i
    where m.user_id = eu.id and m.valor > 0 and (m.data + i) between lim.ini and lim.fim
    group by 1
  ),
  fx as (
    select d::date as data,
           sum(case when f.frequencia = 'semanal' then f.valor / 7
                    else f.valor / extract(day from (date_trunc('month', d) + interval '1 month - 1 day'))::numeric end) v
    from public.despesas_fixas f cross join eu cross join lim
    cross join lateral generate_series(greatest(f.inicio, lim.ini), least(coalesce(f.fim, lim.fim), lim.fim), interval '1 day') d
    where f.user_id = eu.id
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
returns table (categoria text, valor numeric)
language sql stable security invoker set search_path = '' as $$
  with eu as (select public.fn_meu_id() as id),
  lim as (select p_inicio as ini, least(p_fim, public.fn_hoje()) as fim),
  itens as (
    select c.nome, d.valor
    from public.despesas d join public.categorias_despesa c on c.id = d.categoria_id, eu, lim
    where d.user_id = eu.id and d.data between lim.ini and lim.fim
    union all
    select c.nome,
           case when f.frequencia = 'semanal' then f.valor / 7
                else f.valor / extract(day from (date_trunc('month', dd) + interval '1 month - 1 day'))::numeric end
    from public.despesas_fixas f join public.categorias_despesa c on c.id = f.categoria_id
    cross join eu cross join lim
    cross join lateral generate_series(greatest(f.inicio, lim.ini), least(coalesce(f.fim, lim.fim), lim.fim), interval '1 day') dd
    where f.user_id = eu.id
    union all
    select 'Gasolina', a.valor from public.abastecimentos a, eu, lim
    where a.user_id = eu.id and a.data between lim.ini and lim.fim
    union all
    select 'Manutenção', m.valor / m.rateio_dias
    from public.manutencoes m cross join eu cross join lim cross join lateral generate_series(0, m.rateio_dias - 1) i
    where m.user_id = eu.id and m.valor > 0 and (m.data + i) between lim.ini and lim.fim
  )
  select nome, round(sum(valor), 2) from itens group by nome having sum(valor) > 0 order by 2 desc;
$$;

-- Km atual estimado de uma moto (p_moto_id = id sequencial)
create or replace function public.fn_km_atual(p_moto_id bigint)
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
create or replace function public.fn_status_pecas(p_moto_id bigint)
returns table (
  peca_id text, peca text, modo public.modo_intervalo, intervalo_km integer, fonte_intervalo text,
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
    select p.id, p.nome, p.intervalo_km_padrao, p.por_desgaste, p.ordem,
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
  select c.id, c.nome, c.modo, c.intervalo, c.fonte,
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

revoke all on function public.fn_definir_moto_principal(uuid), public.fn_hoje(), public.fn_resumo_diario(date, date),
  public.fn_resumo_periodo(text, date, date), public.fn_gastos_por_categoria(date, date),
  public.fn_km_atual(bigint), public.fn_status_pecas(bigint) from public, anon;
grant execute on function public.fn_definir_moto_principal(uuid), public.fn_hoje(), public.fn_resumo_diario(date, date),
  public.fn_resumo_periodo(text, date, date), public.fn_gastos_por_categoria(date, date),
  public.fn_km_atual(bigint), public.fn_status_pecas(bigint) to authenticated;
revoke all on function public.fn_resolver_moto() from public, anon, authenticated;

-- ---------- 8. Recria os usuários que já tinham cadastro ----------
insert into public.usuarios (auth_id, email, nome)
select u.id, u.email, coalesce(nullif(trim(u.raw_user_meta_data ->> 'nome'), ''), split_part(u.email, '@', 1))
from auth.users u order by u.created_at;

insert into public.motos (user_id, apelido, principal)
select id, 'Minha moto', true from public.usuarios order by id;
