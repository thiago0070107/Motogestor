/* Detalhes de um dia da agenda. */
import { Empty, Row } from "../Lista";
import { Money } from "../Money";
import { Sheet } from "../Sheet";
import { rateioDays } from "../../lib/calculos";
import { CAT_ICON, ITEM_BY_KEY } from "../../lib/constantes";
import { fmtDay, fmtNum, formatCurrency } from "../../lib/formato";
import { st } from "../../styles/estilos";

export function DaySheet({ iso, onClose, state, ledger }) {
  if (!iso) return null;
  const d = ledger.day(iso);
  const ganhos = state.ganhos.filter(g => g.date === iso);
  const diarias = state.despesas.filter(x => x.freq === "diaria" && x.date === iso);
  const fuel = state.abastecimentos.filter(a => a.date === iso);
  const maint = state.manutencoes.filter(m => m.date === iso);
  return (
    <Sheet open onClose={onClose} title={`📅 ${fmtDay(iso)}`}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
        {[["Ganhos", d.ganhos, "var(--emerald-text)"], ["Gastos", d.gastos, "var(--danger-text)"], ["Lucro", d.lucro, d.lucro >= 0 ? "#4F8EF7" : "#EF4444"]].map(([l, v, c]) => (
          <div key={l} style={st.miniCard}><div style={st.miniLabel}>{l}</div><Money value={v} style={{ fontWeight: 700, fontSize: 13.5, color: c, display: "block", marginTop: 4 }} /></div>
        ))}
      </div>
      {ganhos.map(g => <Row key={g.id} icon="💰" title={g.app} sub={g.nota} value={`+${formatCurrency(g.valor)}`} valueColor="var(--emerald-text)" />)}
      {diarias.map(x => <Row key={x.id} icon={CAT_ICON[x.cat]} title={x.cat} sub={x.nota} value={`−${formatCurrency(x.valor)}`} valueColor="var(--danger-text)" />)}
      {fuel.map(a => <Row key={a.id} icon="⛽" title="Gasolina" sub={a.litros ? `${fmtNum(a.litros)} L` : ""} value={`−${formatCurrency(a.valor)}`} valueColor="var(--danger-text)" />)}
      {maint.map(m => <Row key={m.id} icon={ITEM_BY_KEY[m.item]?.icon} title={ITEM_BY_KEY[m.item]?.label} sub={`${m.km.toLocaleString("pt-BR")} km${rateioDays(m) > 1 && m.valor ? ` · dividido em ${rateioDays(m)} dias` : ""}`} value={m.valor ? formatCurrency(m.valor) : "grátis"} valueColor="var(--brand-text)" />)}
      {d.fixas > 0 && <Row icon="📌" title="Despesas fixas do dia" sub="parte diária das semanais/mensais" value={`−${formatCurrency(d.fixas)}`} valueColor="var(--danger-text)" />}
      {d.maint - maint.filter(m => rateioDays(m) === 1).reduce((a, m) => a + (m.valor || 0), 0) > 0.01 && <Row icon="🔧" title="Manutenção dividida" sub="parte diária de uma manutenção" value={`−${formatCurrency(d.maint - maint.filter(m => rateioDays(m) === 1).reduce((a, m) => a + (m.valor || 0), 0))}`} valueColor="var(--danger-text)" />}
      {!ganhos.length && !diarias.length && !fuel.length && !maint.length && d.fixas === 0 && <Empty icon="😴" title="Dia sem lançamentos" text="" />}
    </Sheet>
  );
}
