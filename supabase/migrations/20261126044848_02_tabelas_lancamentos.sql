-- Tabelas do dia a dia. IDs são UUID gerados no aparelho (salvar offline e reenviar sem duplicar).
-- Toda tabela tem user_id → perfis (exclusão em cascata). FKs compostas (moto_id, user_id)
-- garantem que um lançamento só pode apontar para uma moto do mesmo dono.

create table public.motos (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  apelido        text not null default 'Minha moto' check (char_length(apelido) between 1 and 60),
  marca          text,
  modelo         text,
  ano            smallint check (ano is null or ano between 1950 and 2100),
  placa          text check (placa is null or placa ~ '^[A-Z]{3}-?[0-9][A-Z0-9][0-9]{2}$'),
  cilindrada     smallint check (cilindrada is null or cilindrada between 50 and 2000),
  principal      boolean not null default false,
  ativa          boolean not null default true,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  unique (id, user_id)
);
create unique index ux_motos_principal on public.motos (user_id) where principal;
create index ix_motos_user on public.motos (user_id);
comment on table public.motos is 'Motos do usuário. Apenas uma pode ser a principal.';

create table public.ganhos (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  aplicativo_id  text not null references public.aplicativos (id),
  data           date not null,
  valor          numeric(10,2) not null check (valor > 0),
  observacao     text check (char_length(observacao) <= 200),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index ix_ganhos_user_data on public.ganhos (user_id, data desc);
create index ix_ganhos_aplicativo on public.ganhos (aplicativo_id);

create table public.despesas (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  categoria_id   text not null references public.categorias_despesa (id),
  data           date not null,
  valor          numeric(10,2) not null check (valor > 0),
  observacao     text check (char_length(observacao) <= 200),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index ix_despesas_user_data on public.despesas (user_id, data desc);
create index ix_despesas_categoria on public.despesas (categoria_id);

create table public.despesas_fixas (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  categoria_id   text not null references public.categorias_despesa (id),
  frequencia     public.frequencia_fixa not null,
  valor          numeric(10,2) not null check (valor > 0),
  inicio         date not null,
  fim            date,
  observacao     text check (char_length(observacao) <= 200),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  check (fim is null or fim >= inicio)
);
create index ix_despesas_fixas_user on public.despesas_fixas (user_id, inicio);
create index ix_despesas_fixas_categoria on public.despesas_fixas (categoria_id);

create table public.abastecimentos (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  moto_id        uuid not null,
  data           date not null,
  litros         numeric(6,2) check (litros is null or litros > 0),
  valor          numeric(10,2) not null check (valor > 0),
  km_rodados     integer check (km_rodados is null or km_rodados > 0),
  preco_litro    numeric(8,3) generated always as (case when litros > 0 then round(valor / litros, 3) end) stored,
  consumo_km_l   numeric(6,2) generated always as (case when litros > 0 and km_rodados > 0 then round(km_rodados / litros, 2) end) stored,
  observacao     text check (char_length(observacao) <= 200),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  foreign key (moto_id, user_id) references public.motos (id, user_id) on delete cascade
);
create index ix_abastecimentos_user_data on public.abastecimentos (user_id, data desc);
create index ix_abastecimentos_moto on public.abastecimentos (moto_id, user_id, data);

create table public.leituras_odometro (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  moto_id        uuid not null,
  data           date not null,
  km             integer not null check (km >= 0),
  origem         public.origem_leitura not null default 'manual',
  criado_em      timestamptz not null default now(),
  foreign key (moto_id, user_id) references public.motos (id, user_id) on delete cascade
);
create index ix_leituras_moto on public.leituras_odometro (moto_id, user_id, data desc);

create table public.manutencoes (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  moto_id        uuid not null,
  peca_id        text not null references public.pecas (id),
  data           date not null,
  km             integer not null check (km >= 0),
  valor          numeric(10,2) not null default 0 check (valor >= 0),
  rateio_dias    smallint not null default 1 check (rateio_dias between 1 and 365),
  oficina        text check (char_length(oficina) <= 120),
  observacao     text check (char_length(observacao) <= 200),
  foto_path      text check (foto_path is null or foto_path ~ '^[0-9a-f-]{36}/'),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  foreign key (moto_id, user_id) references public.motos (id, user_id) on delete cascade
);
create index ix_manutencoes_user_data on public.manutencoes (user_id, data desc);
create index ix_manutencoes_moto_peca on public.manutencoes (moto_id, user_id, peca_id, km);
create index ix_manutencoes_peca on public.manutencoes (peca_id);
comment on column public.manutencoes.rateio_dias is 'Em quantos dias o custo é dividido no lucro diário.';
comment on column public.manutencoes.foto_path is 'Caminho da foto do odômetro no bucket "odometros" ({user_id}/{arquivo}).';

create table public.intervalos_peca (
  moto_id        uuid not null,
  user_id        uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  peca_id        text not null references public.pecas (id),
  modo           public.modo_intervalo not null default 'auto',
  intervalo_km   integer check (intervalo_km is null or intervalo_km > 0),
  atualizado_em  timestamptz not null default now(),
  primary key (moto_id, peca_id),
  foreign key (moto_id, user_id) references public.motos (id, user_id) on delete cascade,
  check (modo <> 'fixo' or intervalo_km is not null)
);
create index ix_intervalos_user on public.intervalos_peca (user_id);
create index ix_intervalos_peca on public.intervalos_peca (peca_id);

create trigger trg_motos_atualizado_em before update on public.motos for each row execute function public.fn_set_atualizado_em();
create trigger trg_ganhos_atualizado_em before update on public.ganhos for each row execute function public.fn_set_atualizado_em();
create trigger trg_despesas_atualizado_em before update on public.despesas for each row execute function public.fn_set_atualizado_em();
create trigger trg_despesas_fixas_atualizado_em before update on public.despesas_fixas for each row execute function public.fn_set_atualizado_em();
create trigger trg_abastecimentos_atualizado_em before update on public.abastecimentos for each row execute function public.fn_set_atualizado_em();
create trigger trg_manutencoes_atualizado_em before update on public.manutencoes for each row execute function public.fn_set_atualizado_em();
create trigger trg_intervalos_atualizado_em before update on public.intervalos_peca for each row execute function public.fn_set_atualizado_em();

-- Ao criar o perfil, cria também a primeira moto (principal)
create or replace function public.fn_moto_inicial()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.motos (user_id, apelido, principal) values (new.id, 'Minha moto', true);
  return new;
end;
$$;
revoke all on function public.fn_moto_inicial() from public, anon, authenticated;
create trigger trg_perfis_moto_inicial after insert on public.perfis
  for each row execute function public.fn_moto_inicial();
