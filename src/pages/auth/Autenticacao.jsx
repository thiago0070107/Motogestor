import { useState } from "react";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { Cadastro } from "./Cadastro";
import { ConfirmarEmail } from "./ConfirmarEmail";
import { Login } from "./Login";
import { RecuperarSenha } from "./RecuperarSenha";

/* Controla qual tela de autenticação aparece: login | cadastro | confirmar | recuperar */
export function AuthScreen({ onLogged, onSetup }) {
  const [tela, setTela] = useState("login");
  const [email, setEmail] = useState(() => localStorage.getItem("motogestor_last_email") || "");
  const [flash, setFlash] = useState(null);
  const go = (t, msg = null) => { setFlash(msg); setTela(t); };
  const comAbas = tela === "login" || tela === "cadastro";

  return (
    <AuthLayout footer={<button type="button" className="link-btn" onClick={onSetup}>⚙️ Servidor</button>}>
      {comAbas ? (
        <div className="auth-tabs">
          <div className="auth-tab-pill" style={{ transform: `translateX(${tela === "cadastro" ? "100%" : "0"})` }} />
          <button type="button" className={tela === "login" ? "on" : ""} onClick={() => go("login")}>Entrar</button>
          <button type="button" className={tela === "cadastro" ? "on" : ""} onClick={() => go("cadastro")}>Criar conta</button>
        </div>
      ) : (
        <button type="button" className="auth-back" onClick={() => go("login")}>← Voltar para o login</button>
      )}

      {tela === "login" && <Login key={"login" + (flash?.text || "")} email={email} setEmail={setEmail} onLogged={onLogged} onForgot={() => go("recuperar")} flash={flash} />}
      {tela === "cadastro" && <Cadastro email={email} setEmail={setEmail} onLogged={onLogged} onNeedsConfirmation={() => go("confirmar")} />}
      {tela === "confirmar" && <ConfirmarEmail email={email} onLogged={onLogged} onAlreadyConfirmed={() => go("login", { type: "ok", text: "Se já tocou no link do e-mail, é só entrar com sua senha." })} />}
      {tela === "recuperar" && <RecuperarSenha email={email} setEmail={setEmail} onLogged={onLogged} />}
    </AuthLayout>
  );
}
