-- ai_usage: contador diário de uso de IA por usuário (enforcement no servidor)
-- Aplicar via Dashboard (SQL Editor) ou `supabase db push`.
-- Acesso: apenas service_role (Edge Functions). Nenhum acesso via anon/authenticated.

create table if not exists public.ai_usage (
  firebase_uid text not null,
  day date not null,
  feature text not null default 'astrologer-chat',
  request_count int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (firebase_uid, day, feature)
);

alter table public.ai_usage enable row level security;

revoke all on table public.ai_usage from public, anon, authenticated;

comment on table public.ai_usage is 'Contador diário de chamadas de IA por usuário Firebase. Acesso somente via service_role nas Edge Functions.';

-- Incrementa atomicamente e retorna o novo total.
-- Retorna valor > p_limit quando o limite já foi atingido (sem incrementar),
-- para a função chamadora responder 429 sem chamar a IA.
create or replace function public.increment_ai_usage(
  p_uid text,
  p_day date,
  p_feature text,
  p_limit int
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  -- Serializa chamadas concorrentes do mesmo usuário/dia/feature.
  perform pg_advisory_xact_lock(hashtext(p_uid || '|' || p_day::text || '|' || p_feature));

  select request_count into v_count
  from public.ai_usage
  where firebase_uid = p_uid and day = p_day and feature = p_feature;

  if not found then
    insert into public.ai_usage (firebase_uid, day, feature, request_count)
    values (p_uid, p_day, p_feature, 1);
    return 1;
  end if;

  if v_count >= p_limit then
    return v_count + 1; -- sinaliza limite atingido, sem incrementar
  end if;

  update public.ai_usage
  set request_count = v_count + 1,
      updated_at = now()
  where firebase_uid = p_uid and day = p_day and feature = p_feature
  returning request_count into v_count;

  return v_count;
end;
$$;

revoke all on function public.increment_ai_usage(text, date, text, int) from public, anon, authenticated;
grant execute on function public.increment_ai_usage(text, date, text, int) to service_role;
