/* Conexão com o Supabase e tradução das mensagens de erro de autenticação */
import { createClient } from "@supabase/supabase-js";

export const CFG_KEY = "motogestor_supabase";

// Projeto Supabase padrão do MotoGestor. A chave publishable é pública por natureza;
// a segurança dos dados vem das regras RLS do banco. Assim o app funciona em qualquer
// hospedagem (Vercel etc.) sem precisar configurar variáveis de ambiente.
const PADRAO = {
  url: "https://tobzmgcscalfgylriggq.supabase.co",
  key: "sb_publishable_f6-9ZOb6QYKKbxUUyHQPzA_4RqYrOXc",
};

export function getConfig() {
  try {
    // 1) variáveis do .env (VITE_SUPABASE_URL / VITE_SUPABASE_KEY)  2) config no HTML
    // 3) digitada na tela de configuração  4) projeto padrão
    const env = { url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_KEY };
    if (env.url && env.key) return env;
    const pre = window.MOTOGESTOR_CONFIG;
    if (pre?.url && pre?.key) return pre;
    const c = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
    return c?.url && c?.key ? c : PADRAO;
  } catch { return PADRAO; }
}

let _client = null, _clientUrl = null;

export function getClient() {
  const cfg = getConfig();
  if (!cfg) return null;
  if (!_client || _clientUrl !== cfg.url) {
    _client = createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "motogestor_auth" } });
    _clientUrl = cfg.url;
  }
  return _client;
}


export function traduzErro(e) {
  const m = (e?.message || String(e || "")).toLowerCase();
  if (m.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Este e-mail já tem cadastro. Tente entrar.";
  if (m.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return "Muitas tentativas. Espere um minuto e tente de novo.";
  if (m.includes("token has expired") || m.includes("invalid") && m.includes("otp") || m.includes("token")) return "Código inválido ou expirado. Peça um novo.";
  if (m.includes("password should be") || m.includes("weak")) return "Senha fraca: use pelo menos 6 caracteres.";
  if (m.includes("same password") || m.includes("different from the old")) return "A nova senha precisa ser diferente da antiga.";
  if (m.includes("unable to validate email") || m.includes("invalid email")) return "E-mail inválido.";
  if (m.includes("fetch") || m.includes("network") || m.includes("failed to")) return "Sem conexão com o servidor. Verifique a internet.";
  return e?.message || "Algo deu errado. Tente novamente.";
}
