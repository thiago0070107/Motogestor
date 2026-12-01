-- Row Level Security: cada usuário só acessa os próprios registros.

alter table public.aplicativos enable row level security;
alter table public.categorias_despesa enable row level security;
alter table public.pecas enable row level security;
create policy "leitura publica" on public.aplicativos for select to anon, authenticated using (true);
create policy "leitura publica" on public.categorias_despesa for select to anon, authenticated using (true);
create policy "leitura publica" on public.pecas for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.aplicativos, public.categorias_despesa, public.pecas from anon, authenticated;

alter table public.perfis enable row level security;
create policy "ver meu perfil" on public.perfis for select to authenticated using ((select auth.uid()) = id);
create policy "editar meu perfil" on public.perfis for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke all on public.perfis from anon;
revoke insert, delete, truncate on public.perfis from authenticated;

do $$
declare t text;
begin
  foreach t in array array['motos','ganhos','despesas','despesas_fixas','abastecimentos','leituras_odometro','manutencoes','intervalos_peca']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "ver meus registros" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "criar meus registros" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "editar meus registros" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "apagar meus registros" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke truncate on public.%I from authenticated', t);
  end loop;
end $$;

-- Trocar a moto principal com segurança (uma de cada vez)
create or replace function public.fn_definir_moto_principal(p_moto_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.motos where id = p_moto_id and user_id = (select auth.uid())) then
    raise exception 'Moto não encontrada';
  end if;
  update public.motos set principal = false where user_id = (select auth.uid()) and principal and id <> p_moto_id;
  update public.motos set principal = true, ativa = true where id = p_moto_id;
end;
$$;
revoke all on function public.fn_definir_moto_principal(uuid) from public, anon;
grant execute on function public.fn_definir_moto_principal(uuid) to authenticated;
