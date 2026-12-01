import { useState } from "react";
import { AField, Message, PasswordField, StrengthMeter, SubmitButton, emailOk } from "../../components/auth/Campos";
import { AuthHeader } from "../../components/auth/AuthLayout";
import { normEmail, onlyDigits, useAuthForm } from "../../components/auth/useAuthForm";
import { getClient } from "../../lib/supabase";

/* Duas etapas: 1) pedir o código por e-mail  2) digitar o código + nova senha */
export function RecuperarSenha({ email, setEmail, onLogged }) {
  const [etapa, setEtapa] = useState("email");
  const [code, setCode] = useState("");
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");
  const { loading, msg, setMsg, fail, run } = useAuthForm();

  const pedirCodigo = (e) => {
    e?.preventDefault();
    const em = normEmail(email);
    if (!emailOk(em)) return fail("Digite o e-mail da sua conta.");
    run(async () => {
      const { error } = await getClient().auth.resetPasswordForEmail(em);
      if (error) throw error;
      setEtapa("codigo");
      setMsg({ type: "ok", text: `Se ${em} tiver conta, um código chegou no e-mail.` });
    });
  };

  const redefinir = (e) => {
    e.preventDefault();
    if (onlyDigits(code).length < 6) return fail("Digite o código do e-mail.");
    if (senha.length < 6) return fail("A nova senha precisa ter pelo menos 6 caracteres.");
    if (senha !== senha2) return fail("As senhas não são iguais.");
    run(async () => {
      const client = getClient();
      const { data, error } = await client.auth.verifyOtp({ email: normEmail(email), token: onlyDigits(code), type: "recovery" });
      if (error) throw error;
      const { error: e2 } = await client.auth.updateUser({ password: senha });
      if (e2) throw e2;
      setMsg({ type: "ok", text: "Senha alterada! Entrando…" });
      setTimeout(() => onLogged(data.session), 700);
    });
  };

  if (etapa === "email") {
    return (
      <div className="auth-pane">
        <AuthHeader title="Esqueceu a senha?" subtitle="Enviamos um código para o seu e-mail" />
        <form onSubmit={pedirCodigo} noValidate>
          <AField icon="✉️" type="email" value={email} onChange={setEmail} placeholder="seu@email.com" autoComplete="email" inputMode="email" />
          <Message msg={msg} />
          <SubmitButton loading={loading}>Enviar código</SubmitButton>
        </form>
      </div>
    );
  }

  return (
    <div key="codigo" className="auth-pane">
      <AuthHeader title="Nova senha" subtitle="Digite o código e escolha a nova senha" />
      <form onSubmit={redefinir} noValidate>
        <div className="auth-email-chip">✉️ {email}</div>
        <AField icon="🔢" value={code} onChange={v => setCode(onlyDigits(v).slice(0, 10))} placeholder="000000" inputMode="numeric" maxLength={10} autoComplete="one-time-code" big />
        <PasswordField value={senha} onChange={setSenha} placeholder="Nova senha" autoComplete="new-password" />
        <StrengthMeter value={senha} />
        <PasswordField value={senha2} onChange={setSenha2} placeholder="Repita a senha" autoComplete="new-password" />
        {senha2 && <div className={`match ${senha === senha2 ? "ok" : "bad"}`}>{senha === senha2 ? "✓ As senhas conferem" : "✕ As senhas não conferem"}</div>}
        <Message msg={msg} />
        <SubmitButton loading={loading}>Salvar nova senha</SubmitButton>
        <button type="button" className="link-btn" style={{ width: "100%", marginTop: 10 }} onClick={() => pedirCodigo()} disabled={loading}>Não chegou? Reenviar</button>
      </form>
    </div>
  );
}
