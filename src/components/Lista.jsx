/* Linha de lista e estado vazio. */
import { st } from "../styles/estilos";

export function Row({ icon, title, sub, value, valueColor, onDelete, onClick, thumb }) {
  return (
    <div style={st.listRow} className={onClick ? "tap row-tap" : ""} onClick={onClick}>
      <div style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0 }}>
        {thumb || (icon && <div style={st.rowIcon}>{icon}</div>)}
        <div style={{ minWidth: 0 }}>
          <div style={st.rowTitle}>{title}</div>
          {sub && <div style={st.rowSub}>{sub}</div>}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
        {value !== undefined && <div className="num" style={{ fontWeight: 700, fontSize: 14, color: valueColor || "var(--text)" }}>{value}</div>}
        {onDelete && <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="btn-ghost" aria-label="Excluir" style={st.iconBtn}>✕</button>}
      </div>
    </div>
  );
}

export function Empty({ icon, title, text }) {
  return (
    <div style={st.emptyState}>
      <div style={{ fontSize: 30, marginBottom: 6 }} className="float">{icon}</div>
      <div style={{ color: "var(--text)", fontWeight: 700, fontSize: 14, marginBottom: 3 }}>{title}</div>
      {text}
    </div>
  );
}
