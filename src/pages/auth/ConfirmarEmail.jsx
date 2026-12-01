import { useState } from "react";
import { AField, Message, SubmitButton } from "../../components/auth/Campos";
import { AuthHeader } from "../../components/auth/AuthLayout";
import { normEmail, onlyDigits, useAuthForm } from "../../components/auth/useAuthForm";
import { getClient } from "../../lib/supabase";

export function ConfirmarEmail({ email, onLogged, onAlreadyConfirmed }) {
  const [code, setCode] = useState("");
  const { loading, msg, setMsg, fail, run } = useAuthForm({ type: "ok", text: `Enviamos um código para ${email}.` });

  const submit = (e) => {
    e.preventDefault();
    if (onlyDigits(code).length < 6) return fail("Digite o código que chegou no e-mail.");
    run(async () => {
      const { data, error } = await getClient().auth.verifyOtp({ email: normEmail(email), token: onlyDigits(code), type: "signup" });
      if (error) throw error;
      onLogged(data.session);
    });
  };
  const resend = () => run(async () => {
    const { error } = await getClient().auth.resend({ type: "signup", email: normEmail(email) });
    if (error) throw error;
    setMsg({ type: "ok", text: "Código reenviado." });
  });

  return (
    <div className="auth-pane">
      <AuthHeader title="Confirme seu e-mail" subtitle="Toque no link que enviamos ou digite o código" />
      <form onSubmit={submit} noValidate>
        <div className="auth-email-chip">✉️ {email}</div>
        <AField icon="🔢" value={code} onChange={v => setCode(onlyDigits(v).slice(0, 10))} placeholder="000000" inputMode="numeric" maxLength={10} autoComplete="one-time-code" big />
        <Message msg={msg} />
        <SubmitButton loading={loading}>Confirmar</SubmitButton>
        <button type="button" className="link-btn" style={{ width: "100%", marginTop: 10 }} onClick={onAlreadyConfirmed}>Já confirmei pelo link → Entrar</button>
        <button type="button" className="link-btn" style={{ width: "100%", marginTop: 4 }} onClick={resend} disabled={loading}>Não chegou? Reenviar</button>
      </form>
    </div>
  );
}
