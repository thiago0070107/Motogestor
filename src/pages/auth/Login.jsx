import { useState } from "react";
import { AField, Message, PasswordField, SubmitButton, emailOk } from "../../components/auth/Campos";
import { AuthHeader } from "../../components/auth/AuthLayout";
import { normEmail, useAuthForm } from "../../components/auth/useAuthForm";
import { getClient } from "../../lib/supabase";

export function Login({ email, setEmail, onLogged, onForgot, flash }) {
  const [senha, setSenha] = useState("");
  const { loading, msg, fail, run } = useAuthForm(flash);

  const submit = (e) => {
    e.preventDefault();
    const em = normEmail(email);
    if (!emailOk(em)) return fail("Digite um e-mail válido.");
    if (!senha) return fail("Digite sua senha.");
    run(async () => {
      const { data, error } = await getClient().auth.signInWithPassword({ email: em, password: senha });
      if (error) throw error;
      localStorage.setItem("motogestor_last_email", em);
      onLogged(data.session);
    });
  };

  return (
    <div className="auth-pane">
      <AuthHeader title="Bem-vindo de volta" subtitle="Entre para ver seu lucro real" />
      <form onSubmit={submit} noValidate>
        <AField icon="✉️" type="email" value={email} onChange={setEmail} placeholder="seu@email.com" autoComplete="email" inputMode="email" />
        <PasswordField value={senha} onChange={setSenha} />
        <button type="button" className="link-btn forgot" onClick={onForgot}>Esqueci minha senha</button>
        <Message msg={msg} />
        <SubmitButton loading={loading}>Entrar</SubmitButton>
      </form>
    </div>
  );
}
