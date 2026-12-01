-- Tipos, tabelas de referência e perfil do usuário (1:1 com auth.users).
-- Cadastro, senha e recuperação de senha ficam no esquema auth (Supabase Auth).

create type public.frequencia_fixa as enum ('semanal', 'mensal');
create type public.tipo_categoria as enum ('variavel', 'fixa');
create type public.modo_intervalo as enum ('auto', 'fixo', 'desgaste');
create type public.origem_leitura as enum ('manual', 'importacao');

create or replace function public.fn_set_atualizado_em()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create table public.aplicativos (
  id          text primary key check (id ~ '^[a-z0-9_]+$'),
  nome        text not null unique,
  cor_hex     text not null check (cor_hex ~ '^#[0-9A-Fa-f]{6}$'),
  cor_texto   text not null default '#FFFFFF' check (cor_texto ~ '^#[0-9A-Fa-f]{6}$'),
  ordem       smallint not null default 0,
  ativo       boolean not null default true
);
comment on table public.aplicativos is 'Catálogo de aplicativos de entrega.';

create table public.categorias_despesa (
  id      text primary key check (id ~ '^[a-z0-9_]+$'),
  nome    text not null,
  tipo    public.tipo_categoria not null,
  icone   text not null,
  ordem   smallint not null default 0,
  ativo   boolean not null default true,
  unique (nome, tipo)
);
comment on table public.categorias_despesa is 'Categorias de despesas variáveis (do dia) e fixas (semanais/mensais).';

create table public.pecas (
  id                   text primary key check (id ~ '^[a-z0-9_]+$'),
  nome                 text not null unique,
  icone                text not null,
  descricao            text,
  intervalo_km_padrao  integer check (intervalo_km_padrao is null or intervalo_km_padrao > 0),
  por_desgaste         boolean not null default false,
  ordem                smallint not null default 0
);
comment on table public.pecas is 'Catálogo de peças/serviços de manutenção com intervalo de referência.';

create table public.perfis (
  id             uuid primary key references auth.users (id) on delete cascade,
  nome           text not null check (char_length(nome) between 1 and 120),
  telefone       text check (telefone is null or telefone ~ '^\+?[0-9 ()-]{8,20}$'),
  cidade         text,
  fuso_horario   text not null default 'America/Sao_Paulo',
  meta_diaria    numeric(10,2) not null default 300  check (meta_diaria  >= 0),
  meta_semanal   numeric(10,2) not null default 1800 check (meta_semanal >= 0),
  meta_mensal    numeric(10,2) not null default 7000 check (meta_mensal  >= 0),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
comment on table public.perfis is 'Dados do motoboy. Cadastro, senha e recuperação ficam em auth.* (Supabase Auth).';

create trigger trg_perfis_atualizado_em before update on public.perfis
  for each row execute function public.fn_set_atualizado_em();

create or replace function public.fn_novo_usuario()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'nome'), ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.fn_novo_usuario() from public, anon, authenticated;

create trigger trg_auth_novo_usuario after insert on auth.users
  for each row execute function public.fn_novo_usuario();

insert into public.aplicativos (id, nome, cor_hex, cor_texto, ordem) values
  ('ifood', 'iFood', '#EA1D2C', '#FFFFFF', 1),
  ('99_entrega', '99 Entrega', '#FFD200', '#000000', 2),
  ('uber_flash', 'Uber Flash', '#000000', '#FFFFFF', 3),
  ('lalamove', 'Lalamove', '#FF6600', '#FFFFFF', 4),
  ('mercado_livre', 'Mercado Livre', '#FFE600', '#000000', 5),
  ('keeta', 'Keeta', '#00B8D9', '#FFFFFF', 6),
  ('particular', 'Particular', '#4CAF50', '#FFFFFF', 7);

insert into public.categorias_despesa (id, nome, tipo, icone, ordem) values
  ('alimentacao', 'Alimentação', 'variavel', 'utensils', 1),
  ('lavagem', 'Lavagem', 'variavel', 'sparkles', 2),
  ('estacionamento', 'Estacionamento', 'variavel', 'circle-parking', 3),
  ('recarga_celular', 'Recarga celular', 'variavel', 'smartphone', 4),
  ('pedagio', 'Pedágio', 'variavel', 'route', 5),
  ('multa', 'Multa', 'variavel', 'siren', 6),
  ('outros', 'Outros', 'variavel', 'package', 7),
  ('parcela_moto', 'Parcela da moto', 'fixa', 'bike', 1),
  ('aluguel_moto', 'Aluguel da moto', 'fixa', 'key', 2),
  ('seguro', 'Seguro', 'fixa', 'shield', 3),
  ('plano_celular', 'Plano de celular', 'fixa', 'signal', 4),
  ('bag_bau', 'Bag/Baú', 'fixa', 'backpack', 5),
  ('mei_impostos', 'MEI/Impostos', 'fixa', 'receipt-text', 6),
  ('outros_fixos', 'Outros fixos', 'fixa', 'pin', 7);

insert into public.pecas (id, nome, icone, descricao, intervalo_km_padrao, por_desgaste, ordem) values
  ('oleo', 'Troca de Óleo', 'droplet', 'Óleo do motor (mineral/semissintético)', 2000, false, 1),
  ('filtro_oleo', 'Filtro de Óleo', 'filter', 'Trocar junto com o óleo a cada 2 trocas', 4000, false, 2),
  ('vela', 'Vela de Ignição', 'zap', 'Vela de ignição padrão ou iridium', 8000, false, 3),
  ('filtro_ar', 'Filtro de Ar', 'wind', 'Limpeza ou substituição do filtro de ar', 10000, false, 4),
  ('corrente', 'Kit Relação', 'link', 'Corrente, coroa e pinhão — lubrificar a cada 500 km', 20000, false, 5),
  ('pastilhas', 'Pastilhas de Freio', 'disc', 'Freio dianteiro e traseiro', 12000, true, 6),
  ('revisao', 'Revisão Geral', 'clipboard-check', 'Regulagem de válvulas, cabo, freios e pneus', 5000, false, 7),
  ('pneu_dianteiro', 'Pneu Dianteiro', 'circle-dot', 'Troca conforme o desgaste · calibre 29 PSI', 20000, true, 8),
  ('pneu_traseiro', 'Pneu Traseiro', 'circle-dot', 'Troca conforme o desgaste · calibre 33 PSI', 12000, true, 9),
  ('fluido_freio', 'Fluido de Freio', 'droplets', 'DOT 3 ou DOT 4 — trocar a cada 2 anos ou 15 mil km', 15000, false, 10),
  ('rolamento', 'Rolamento de Roda', 'refresh-cw', 'Verificar folga e ruído nas rodas', 25000, false, 11),
  ('amortecedor', 'Amortecedor Traseiro', 'bike', 'Verificar vazamento e resposta', 30000, false, 12),
  ('outro', 'Outro serviço', 'hammer', 'Qualquer outro reparo ou peça', null, false, 13);
