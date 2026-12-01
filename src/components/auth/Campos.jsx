/* Campos e peças das telas de autenticação (senha, força da senha, mensagens). */
import { useEffect, useRef, useState } from "react";

export function AuthBg() {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    const move = (e) => {
      const x = (e.touches?.[0]?.clientX ?? e.clientX) / window.innerWidth;
      const y = (e.touches?.[0]?.clientY ?? e.clientY) / window.innerHeight;
      el?.style.setProperty("--px", x.toFixed(3));
      el?.style.setProperty("--py", y.toFixed(3));
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return (
    <div ref={ref} className="auth-bg" aria-hidden="true">
      <div className="glow g1" /><div className="glow g2" /><div className="glow g3" />
      <div className="grid-lines" />
    </div>
  );
}

export function AField({ icon, type = "text", value, onChange, placeholder, autoComplete, right, inputMode, maxLength, big }) {
  return (
    <div className="afield">
      <span className="afield-icon">{icon}</span>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete}
        inputMode={inputMode} maxLength={maxLength} className={big ? "code-input" : ""} />
      {right}
    </div>
  );
}

export function PasswordField({ value, onChange, placeholder = "Senha", autoComplete = "current-password" }) {
  const [show, setShow] = useState(false);
  return (
    <AField icon="🔒" type={show ? "text" : "password"} value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete}
      right={<button type="button" className="eye-btn" onClick={() => setShow(s => !s)} aria-label={show ? "Ocultar senha" : "Mostrar senha"}>{show ? "🙈" : "👁️"}</button>} />
  );
}

export function strength(p) {
  let s = 0;
  if (p.length >= 6) s++;
  if (p.length >= 10) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(4, s);
}

export function StrengthMeter({ value }) {
  if (!value) return null;
  const s = strength(value);
  const labels = ["Muito fraca", "Fraca", "Razoável", "Boa", "Forte"];
  const colors = ["#FF6B6B", "#FF8A5B", "#FFC857", "#4FD1A5", "#34D399"];
  return (
    <div className="meter fade-in">
      <div className="meter-bars">{[0, 1, 2, 3].map(i => <i key={i} style={{ background: i < s ? colors[s] : "rgba(120,160,230,.15)" }} />)}</div>
      <span style={{ color: colors[s] }}>{labels[s]}</span>
    </div>
  );
}

export function SubmitButton({ loading, children, disabled }) {
  return (
    <button type="submit" className="btn btn-primary auth-submit" disabled={loading || disabled}>
      {loading ? <span className="spinner" /> : children}
    </button>
  );
}

export function Message({ msg }) {
  if (!msg) return null;
  return <div key={msg.text} className={`auth-msg ${msg.type} ${msg.type === "error" ? "shake" : "fade-in"}`}>{msg.type === "error" ? "⚠️" : "✅"} {msg.text}</div>;
}

export const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
