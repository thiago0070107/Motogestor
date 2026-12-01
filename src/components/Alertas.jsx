/* Linha de alerta de manutenção e aviso para atualizar o km. */
export function AlertLine({ s }) {
  const over = s.status === "overdue";
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "7px 0" }}>
      <span style={{ fontSize: 14, fontWeight: 600 }}>{s.item.icon} {s.item.label}</span>
      <span className="num" style={{ fontSize: 12, fontWeight: 700, color: over ? "#EF4444" : "#F59E0B", whiteSpace: "nowrap" }}>
        {s.modo === "desgaste" ? "verificar desgaste" : over ? `passou ${Math.abs(s.remaining).toLocaleString("pt-BR")} km` : `faltam ${s.remaining.toLocaleString("pt-BR")} km${s.daysLeft !== null ? ` · ~${s.daysLeft} d` : ""}`}
      </span>
    </div>
  );
}

export function StaleKm({ kmInfo, openKm }) {
  return (
    <div className="stale-banner tap" onClick={openKm}>
      <span style={{ fontSize: 20 }}>🧭</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, fontSize: 13.5 }}>Confira o km no painel</div>
        <div style={{ fontSize: 12, color: "var(--text-3)" }}>Faz {kmInfo.daysSince} dias sem atualizar · estimado <span className="num">{kmInfo.km.toLocaleString("pt-BR")}</span> km</div>
      </div>
      <span className="pill-btn">Atualizar</span>
    </div>
  );
}
