/* Tela Agenda: calendário e históricos de lucro, despesas e revisões. */
import { useState } from "react";
import { Card, CardTitle, SectionTitle, StatCard } from "../components/Card";
import { Segmented } from "../components/Formulario";
import { Empty, Row } from "../components/Lista";
import { Sheet } from "../components/Sheet";
import { DaySheet } from "../components/sheets/DiaSheet";
import { rateioDays } from "../lib/calculos";
import { CAT_ICON, ITEM_BY_KEY, MONTHS, MONTHS_FULL } from "../lib/constantes";
import { daysInMonth, fmtDay, fmtFull, fmtNum, formatCompact, formatCurrency, isoOf, pad, parseIso } from "../lib/formato";
import { usePhoto } from "../lib/fotos";
import { st } from "../styles/estilos";

export function Agenda({ state, api, ledger, showToast, theme }) {
  const [view, setView] = useState("lucro");
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [dayOpen, setDayOpen] = useState(null);
  const [limit, setLimit] = useState(20);
  const [photoOpen, setPhotoOpen] = useState(null);

  const y = month.getFullYear(), mo = month.getMonth();
  const first = (new Date(y, mo, 1).getDay() + 6) % 7;
  const nDays = daysInMonth(month);
  const cells = [...Array(first).fill(null), ...Array.from({ length: nDays }, (_, i) => isoOf(new Date(y, mo, i + 1)))];
  const monthDays = cells.filter(Boolean).filter(iso => iso <= ledger.today && iso >= ledger.earliest);
  const maxAbs = Math.max(1, ...monthDays.map(iso => Math.abs(ledger.day(iso).lucro)));
  const monthTot = monthDays.reduce((a, iso) => { const d = ledger.day(iso); a.g += d.ganhos; a.x += d.gastos; a.l += d.lucro; return a; }, { g: 0, x: 0, l: 0 });

  const daysWithActivity = Object.keys(ledger.by).filter(iso => ledger.by[iso].activity).sort().reverse();

  const despesasList = [
    ...state.despesas.filter(x => x.freq === "diaria").map(x => ({ id: x.id, list: "despesas", date: x.date, icon: CAT_ICON[x.cat] || "📦", title: x.cat, sub: x.nota, valor: x.valor })),
    ...state.despesas.filter(x => x.freq !== "diaria").map(x => ({ id: x.id, list: "despesas", date: x.date, icon: CAT_ICON[x.cat] || "📌", title: `${x.cat} (${x.freq})`, sub: `fixa${x.end ? " · encerrada" : " · ativa"}`, valor: x.valor })),
    ...state.abastecimentos.map(a => ({ id: a.id, list: "abastecimentos", date: a.date, icon: "⛽", title: "Gasolina", sub: a.litros ? `${fmtNum(a.litros)} L` : "", valor: a.valor })),
    ...state.manutencoes.filter(m => m.valor > 0).map(m => ({ id: m.id, list: "manutencoes", date: m.date, icon: ITEM_BY_KEY[m.item]?.icon || "🔧", title: ITEM_BY_KEY[m.item]?.label || "Manutenção", sub: `${m.km.toLocaleString("pt-BR")} km`, valor: m.valor })),
  ].sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));
  const despMonth = despesasList.filter(x => x.date.startsWith(`${y}-${pad(mo + 1)}`));

  const revisoes = [...state.manutencoes].sort((a, b) => (b.date > a.date ? 1 : -1));
  const totalRev = revisoes.reduce((s, m) => s + (m.valor || 0), 0);

  const shiftMonth = (n) => setMonth(new Date(y, mo + n, 1));
  const canNext = new Date(y, mo + 1, 1) <= new Date();

  return (
    <>
      <SectionTitle title="Agenda" subtitle="Seu histórico de lucro, despesas e revisões" theme={theme} />

      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <button onClick={() => shiftMonth(-1)} className="btn-ghost round-btn" style={st.roundBtn}>‹</button>
          <div style={{ textAlign: "center" }}>
            <div className="display" style={{ fontWeight: 700, fontSize: 16 }}>{MONTHS_FULL[mo]} {y}</div>
            <div className="num" style={{ fontSize: 11.5, color: monthTot.l >= 0 ? "var(--emerald-text)" : "var(--danger-text)", fontWeight: 700 }}>{formatCurrency(monthTot.l)} de lucro</div>
          </div>
          <button onClick={() => canNext && shiftMonth(1)} className="btn-ghost round-btn" style={{ ...st.roundBtn, opacity: canNext ? 1 : 0.3 }}>›</button>
        </div>
        <div key={`${y}-${mo}`} className="fade-in" style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>
          {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => <div key={i} style={{ textAlign: "center", fontSize: 10, color: "var(--muted)", fontWeight: 700, paddingBottom: 4 }}>{d}</div>)}
          {cells.map((iso, i) => {
            if (!iso) return <div key={"e" + i} />;
            const inRange = iso <= ledger.today && iso >= ledger.earliest;
            const d = ledger.day(iso);
            const act = ledger.by[iso]?.activity;
            const intensity = inRange ? Math.min(1, Math.abs(d.lucro) / maxAbs) : 0;
            const bg = !inRange || (!act && Math.abs(d.lucro) < 0.01) ? "var(--surface)" :
              d.lucro >= 0 ? `rgba(52,211,153,${0.1 + intensity * 0.45})` : `rgba(255,107,94,${0.1 + intensity * 0.45})`;
            const isToday = iso === ledger.today;
            return (
              <button key={iso} onClick={() => inRange && setDayOpen(iso)} className="cal-cell"
                style={{ ...st.calCell, background: bg, opacity: inRange ? 1 : 0.35, outline: isToday ? "2px solid var(--accent)" : "none", cursor: inRange ? "pointer" : "default" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#eee" }}>{parseIso(iso).getDate()}</span>
                {inRange && act && <span className="num" style={{ fontSize: 8.5, color: "var(--text)", marginTop: 1 }}>{formatCompact(d.lucro)}</span>}
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 14, marginTop: 12, fontSize: 10.5, color: "var(--muted)" }}>
          <span><i style={{ ...st.legendSq, background: "rgba(52,211,153,.5)" }} />lucro</span>
          <span><i style={{ ...st.legendSq, background: "rgba(255,107,94,.5)" }} />prejuízo</span>
          <span>toque num dia para detalhes</span>
        </div>
      </Card>

      <Segmented options={[{ key: "lucro", label: "💰 Lucro" }, { key: "despesas", label: "💸 Despesas" }, { key: "revisoes", label: "🔧 Revisões" }]} value={view} onChange={v => { setView(v); setLimit(20); }} />

      <div key={view} className="fade-in">
        {view === "lucro" && (
          <Card>
            <CardTitle right={<span style={st.hint}>{daysWithActivity.length} dias</span>}>💰 Agenda de lucro</CardTitle>
            {daysWithActivity.length === 0 ? <Empty icon="💰" title="Nenhum dia registrado" text="Lance ganhos e despesas que eles aparecem aqui." /> :
              daysWithActivity.slice(0, limit).map(iso => {
                const d = ledger.day(iso);
                return <Row key={iso} icon={d.lucro >= 0 ? "📈" : "📉"} title={fmtDay(iso)} onClick={() => setDayOpen(iso)}
                  sub={<><span className="num" style={{ color: "var(--emerald-text)" }}>+{formatCurrency(d.ganhos)}</span> · <span className="num" style={{ color: "var(--danger-text)" }}>−{formatCurrency(d.gastos)}</span></>}
                  value={formatCurrency(d.lucro)} valueColor={d.lucro >= 0 ? "var(--emerald-text)" : "#EF4444"} />;
              })}
          </Card>
        )}

        {view === "despesas" && (
          <Card>
            <CardTitle right={<span className="num" style={{ ...st.hint, color: "var(--danger-text)" }}>{formatCurrency(despMonth.reduce((s, x) => s + x.valor, 0))} em {MONTHS[mo]}</span>}>💸 Agenda de despesas</CardTitle>
            {despesasList.length === 0 ? <Empty icon="💸" title="Nenhuma despesa" text="Despesas, gasolina e manutenções aparecem aqui." /> :
              despesasList.slice(0, limit).map(x => (
                <Row key={x.list + x.id} icon={x.icon} title={x.title} sub={`${fmtDay(x.date)}${x.sub ? " · " + x.sub : ""}`}
                  value={`−${formatCurrency(x.valor)}`} valueColor="var(--danger-text)"
                  onDelete={() => { api.remove(x.list, x.id); showToast("Lançamento removido", "error"); }} />
              ))}
          </Card>
        )}

        {view === "revisoes" && (
          <>
            <div style={st.statsGrid}>
              <StatCard icon="🔧" label="Gasto em manutenção" money={totalRev} sub="total" color="#E11D48" />
              <StatCard icon="🧾" label="Serviços feitos" value={revisoes.length} sub={revisoes.length ? `média ${formatCurrency(totalRev / revisoes.length)}` : "—"} color="var(--brand-text)" />
            </div>
            <Card>
              <CardTitle>🔧 Revisões feitas</CardTitle>
              {revisoes.length === 0 ? <Empty icon="🔧" title="Nenhuma revisão" text="Registre na aba Moto, com o km e a foto do odômetro." /> :
                revisoes.map(m => <RevisaoRow key={m.id} m={m} onPhoto={setPhotoOpen} onDelete={() => { api.remove("manutencoes", m.id); showToast("Revisão removida", "error"); }} />)}
            </Card>
          </>
        )}
      </div>

      {((view === "lucro" && daysWithActivity.length > limit) || (view === "despesas" && despesasList.length > limit)) && (
        <button onClick={() => setLimit(l => l + 20)} className="btn-ghost" style={{ ...st.ghostBtn, marginTop: -6, marginBottom: 14, padding: "10px 0" }}>Ver mais ▼</button>
      )}
      <DaySheet iso={dayOpen} onClose={() => setDayOpen(null)} state={state} ledger={ledger} />
      <Sheet open={!!photoOpen} onClose={() => setPhotoOpen(null)} title="📷 Foto do odômetro">
        {photoOpen && <img src={photoOpen} alt="Foto do odômetro" style={{ width: "100%", borderRadius: 14, display: "block" }} />}
      </Sheet>
    </>
  );
}

export function RevisaoRow({ m, onPhoto, onDelete }) {
  const src = usePhoto(m);
  const it = ITEM_BY_KEY[m.item] || { icon: "🔧", label: "Manutenção" };
  const n = rateioDays(m);
  const rate = n > 1 ? ` · dividido em ${n} dias` : "";
  return (
    <Row
      thumb={src ? <img src={src} alt="" onClick={(e) => { e.stopPropagation(); onPhoto(src); }} className="tap" style={st.thumb} /> : <div style={st.rowIcon}>{it.icon}</div>}
      title={`${it.icon} ${it.label}`}
      sub={<><span className="num">{fmtFull(m.date)} · {m.km.toLocaleString("pt-BR")} km</span>{rate}{m.nota ? ` · ${m.nota}` : ""}</>}
      value={m.valor ? formatCurrency(m.valor) : "grátis"} valueColor="var(--brand-text)" onDelete={onDelete} />
  );
}
