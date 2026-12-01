import { MotoSVG } from "../MotoSVG";
import { AuthBg } from "./Campos";

/* Moldura comum das telas de login, cadastro, recuperação e configuração */
export function AuthLayout({ children, footer, logoSize = 120 }) {
  return (
    <div className="auth-screen">
      <AuthBg />
      <div className="auth-wrap">
        <div className="auth-logo">
          <div className="logo-moto"><MotoSVG width={logoSize} /></div>
          <div className="display auth-brand">Moto<span className="brand-text">Gestor</span></div>
        </div>
        <div className="auth-card">{children}</div>
        {footer && <div className="auth-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function AuthHeader({ title, subtitle }) {
  return (
    <>
      <h1 className="display auth-title">{title}</h1>
      <p className="auth-sub">{subtitle}</p>
    </>
  );
}
