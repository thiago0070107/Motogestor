-- Remove a estrutura provisória (JSON por usuário), substituída pelo esquema normalizado
drop trigger if exists motogestor_dados_touch on public.motogestor_dados;
drop table if exists public.motogestor_dados;
drop function if exists public.motogestor_touch();
