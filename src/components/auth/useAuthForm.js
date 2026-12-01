import { useState } from "react";
import { traduzErro } from "../../lib/supabase";

/* Estado comum dos formulários de autenticação: carregando, mensagem e tratamento de erro */
export function useAuthForm(initialMsg = null) {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(initialMsg);
  const fail = (text) => { setMsg({ type: "error", text }); try { navigator.vibrate?.([30, 40, 30]); } catch {} };
  const run = async (fn) => {
    setMsg(null); setLoading(true);
    try { await fn(); } catch (err) { fail(traduzErro(err)); } finally { setLoading(false); }
  };
  return { loading, msg, setMsg, fail, run };
}

export const onlyDigits = (v) => String(v || "").replace(/\D/g, "");
export const normEmail = (v) => String(v || "").trim().toLowerCase();
