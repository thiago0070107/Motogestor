/* Blocos visuais: título de seção, cartão, barra de progresso e cartão de estatística. */
import { Money } from "./Money";
import { st } from "../styles/estilos";

export function SectionTitle({ title, subtitle, theme }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <h1 style={st.sectionTitle} className="display">{title}</h1>
      {subtitle && <div style={st.sectionSub}>{subtitle}</div>}
    </div>
  );
}

export function Card({ children, style, className = "", onClick }) {
  return <section onClick={onClick} className={`card ${onClick ? "tap" : ""} ${className}`} style={{ ...st.card, ...style }}>{children}</section>;
}

export function CardTitle({ children, right }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 8 }}>
      <div style={st.cardTitle}>{children}</div>{right}
    </div>
  );
}

export function Progress({ pct, color }) {
  return (
    <div style={st.progressBg}>
      <div className="progress-fill" style={{ ...st.progressFill, width: `${Math.max(0, Math.min(100, pct))}%`, background: color }} />
    </div>
  );
}

export function StatCard({ icon, label, value, sub, color, money }) {
  return (
    <div className="card stat" style={st.statCard}>
      <div style={{ position: "absolute", top: 0, left: 14, right: 14, height: 2, borderRadius: 2, background: color }} />
      <div style={st.statIcon}>{icon}</div>
      <div style={st.statValue}>{money !== undefined ? <Money value={money} /> : <span className="num">{value}</span>}</div>
      <div style={st.statLabel}>{label}</div>
      {sub && <div style={st.statSub}>{sub}</div>}
    </div>
  );
}
