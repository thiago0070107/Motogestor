-- (Histórico) Estrutura provisória com um JSON por usuário.
-- Substituída pelo esquema normalizado das migrações seguintes e removida na 07.
create table if not exists public.motogestor_dados (
  user_id uuid primary key references auth.users(id) on delete cascade,
  dados jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now(),
  criado_em timestamptz not null default now()
);
alter table public.motogestor_dados enable row level security;
create policy "ler meus dados" on public.motogestor_dados for select to authenticated using ((select auth.uid()) = user_id);
create policy "criar meus dados" on public.motogestor_dados for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "atualizar meus dados" on public.motogestor_dados for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "apagar meus dados" on public.motogestor_dados for delete to authenticated using ((select auth.uid()) = user_id);
create or replace function public.motogestor_touch()
returns trigger language plpgsql set search_path = '' as $$ begin new.atualizado_em := now(); return new; end; $$;
create trigger motogestor_dados_touch before update on public.motogestor_dados for each row execute function public.motogestor_touch();

-- Fotos do odômetro (privadas, até 3 MB, só imagens) — continua em uso
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('odometros', 'odometros', false, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create policy "ler minhas fotos" on storage.objects for select to authenticated using (bucket_id = 'odometros' and (select auth.uid())::text = (storage.foldername(name))[1]);
create policy "enviar minhas fotos" on storage.objects for insert to authenticated with check (bucket_id = 'odometros' and (select auth.uid())::text = (storage.foldername(name))[1]);
create policy "substituir minhas fotos" on storage.objects for update to authenticated using (bucket_id = 'odometros' and (select auth.uid())::text = (storage.foldername(name))[1]);
create policy "apagar minhas fotos" on storage.objects for delete to authenticated using (bucket_id = 'odometros' and (select auth.uid())::text = (storage.foldername(name))[1]);
