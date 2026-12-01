import { useState } from "react";
import { AField, Message, PasswordField, StrengthMeter, SubmitButton, emailOk } from "../../components/auth/Campos";
import { AuthHeader } from "../../components/auth/AuthLayout";
import { normEmail, useAuthForm } from "../../components/auth/useAuthForm";
import { getClient } from "../../lib/supabase";

export function Cadastro({ email, setEmail, onLogged, onNeedsConfirmation }) {
  const [nome, setNome] = useState("");
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");
  const { loading, msg, fail, run } = useAuthForm();

  const submit = (e) => {
    e.preventDefault();
    const em = normEmail(email);
    if (nome.trim().length < 2) return fail("Digite seu nome.");
    if (!emailOk(em)) return fail("Digite um e-mail válido.");
    if (senha.length < 6) return fail("A senha precisa ter pelo menos 6 caracteres.");
    if (senha !== senha2) return fail("As senhas não são iguais.");
    run(async () => {
      // O perfil e a primeira moto são criados pelo banco (gatilhos em auth.users)
      const { data, error } = await getClient().auth.signUp({ email: em, password: senha, options: { data: { nome: nome.trim() } } });
      if (error) throw error;
      localStorage.setItem("motogestor_last_email", em);
      if (data.session) onLogged(data.session);
      else onNeedsConfirmation(em);
    });
  };

  return (
    <div className="auth-pane">
      <AuthHeader title="Crie sua conta" subtitle="Leva menos de 1 minuto" />
      <form onSubmit={submit} noValidate>
        <AField icon="👤" value={nome} onChange={setNome} placeholder="Seu nome" autoComplete="name" />
        <AField icon="✉️" type="email" value={email} onChange={setEmail} placeholder="seu@email.com" autoComplete="email" inputMode="email" />
        <PasswordField value={senha} onChange={setSenha} placeholder="Crie uma senha" autoComplete="new-password" />
        <StrengthMeter value={senha} />
        <PasswordField value={senha2} onChange={setSenha2} placeholder="Repita a senha" autoComplete="new-password" />
        {senha2 && <div className={`match ${senha === senha2 ? "ok" : "bad"}`}>{senha === senha2 ? "✓ As senhas conferem" : "✕ As senhas não conferem"}</div>}
        <Message msg={msg} />
        <SubmitButton loading={loading}>Criar minha conta</SubmitButton>
      </form>
    </div>
  );
}
