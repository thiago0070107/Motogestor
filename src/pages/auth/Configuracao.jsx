/* Tela de configuração do servidor Supabase (usada só se não houver .env). */
import { useState } from "react";
import { AField, Message, SubmitButton } from "../../components/auth/Campos";
import { AuthHeader, AuthLayout } from "../../components/auth/AuthLayout";
import { CFG_KEY, getConfig } from "../../lib/supabase";

export function SetupScreen({ onDone }) {
  const cur = getConfig();
  const [url, setUrl] = useState(cur?.url || "");
  const [key, setKey] = useState(cur?.key || "");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(null);
  const save = async (e) => {
    e.preventDefault();
    setMsg(null);
    const u = url.trim().replace(/\/+$/, "");
    const k = key.trim();
    if (!/^https:\/\/.+/.test(u)) return setMsg({ type: "error", text: "A URL deve começar com https:// (ex: https://abcd.supabase.co)" });
    if (k.length < 20) return setMsg({ type: "error", text: "Cole a chave pública (anon / publishable) completa." });
    setLoading(true);
    try {
      const r = await fetch(`${u}/auth/v1/settings`, { headers: { apikey: k } });
      if (!r.ok) throw new Error(r.status === 401 ? "Chave recusada pelo servidor." : `Servidor respondeu ${r.status}.`);
      localStorage.setItem(CFG_KEY, JSON.stringify({ url: u, key: k }));
      setMsg({ type: "ok", text: "Conectado! 🚀" });
      setTimeout(onDone, 600);
    } catch (err) {
      setMsg({ type: "error", text: err.message?.includes("fetch") ? "Não consegui falar com essa URL. Confira e tente de novo." : err.message });
    }
    setLoading(false);
  };

  const steps = [
    <>Crie uma conta grátis em <b>supabase.com</b> e clique em <b>New project</b>.</>,
    <>No <b>SQL Editor</b>, rode os arquivos da pasta <b>supabase/migrations</b> do projeto, em ordem.</>,
    <>Em <b>Authentication → Email Templates</b>, nos modelos <b>Reset Password</b> e <b>Confirm signup</b>, troque o texto por: <code>Seu código: {"{{ .Token }}"}</code></>,
    <>Em <b>Project Settings → API</b>, copie a <b>Project URL</b> e a chave <b>anon / publishable</b> e cole aqui embaixo.</>,
  ];

  return (
    <AuthLayout logoSize={100}>
      <div className="auth-pane">
        <AuthHeader title="Conectar à nuvem ☁️" subtitle="Faça uma vez só. Depois disso, é só entrar com e-mail e senha em qualquer aparelho." />
        <button type="button" className="setup-toggle" onClick={() => setOpen(o => !o)}>
          <span>📘 Passo a passo</span><span className="chev" style={{ transform: open ? "rotate(180deg)" : "none" }}>▾</span>
        </button>
        {open && <ol className="setup-steps fade-in">{steps.map((s, i) => <li key={i}><span className="step-n">{i + 1}</span><span>{s}</span></li>)}</ol>}
        <form onSubmit={save} noValidate>
          <AField icon="🌐" value={url} onChange={setUrl} placeholder="https://xxxx.supabase.co" autoComplete="off" inputMode="url" />
          <AField icon="🔑" value={key} onChange={setKey} placeholder="Chave anon / publishable" autoComplete="off" />
          <Message msg={msg} />
          <SubmitButton loading={loading}>Conectar</SubmitButton>
        </form>
      </div>
    </AuthLayout>
  );
}
