-- Índices que faltavam para chaves estrangeiras (recomendação do Supabase Advisor)
create index ix_intervalos_moto_user on public.intervalos_peca (moto_id, user_id);
create index ix_leituras_user on public.leituras_odometro (user_id);
