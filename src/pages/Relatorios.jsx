/* Tela Relatórios: gráfico por dia/semana/mês e para onde foi o dinheiro. */
import { useEffect, useMemo, useState } from "react";
import { Card, CardTitle, Progress, SectionTitle, StatCard } from "../components/Card";
import { Segmented } from "../components/Formulario";
import { Delta, LineChart } from "../components/Grafico";
import { Empty } from "../components/Lista";
import { Money } from "../components/Money";
import { buildBuckets } from "../lib/calculos";
import { CAT_ICON, PERIODS, SERIES } from "../lib/constantes";
import { formatCompact, formatCurrency } from "../lib/formato";
import { fetchServerReport } from "../lib/relatorios";
import { st } from "../styles/estilos";

export function Relatorios({ ledger, theme, session, pending }) {
  const [period, setPeriod] = useState("dia");
  const [visible, setVisible] = useState({ fat: true, gastos: true, lucro: true });
  const [showTable, setShowTable] = useState(false);
  const local = useMemo(() => buildBuckets(ledger, period), [ledger, period]);
  const [server, setServer] = useState(null);
  const canServer = session?.mode === "cloud" && !pending && navigator.onLine !== false;
  useEffect(() => {
    let alive = true;
    setServer(null);
    if (!canServer) return;
    fetchServerReport(session.client, ledger, period).then(r => alive && setServer({ ...r, period })).catch(() => alive && setServer(null));
    return () => { alive = false; };
  }, [period, canServer, ledger]);
  const fromServer = !!(server && server.period === period && server.data.length);
  const data = fromServer ? server.data : local;
  const hasData = Object.keys(ledger.by).length > 0;
  const last = data[data.length - 1], prev = data[data.length - 2];
  const pinfo = PERIODS.find(p => p.key === period);

  const totals = data.reduce((a, b) => { a.fat += b.fat; a.gastos += b.gastos; a.lucro += b.lucro; for (const [k, v] of Object.entries(b.cats)) a.cats[k] = (a.cats[k] || 0) + v; return a; }, { fat: 0, gastos: 0, lucro: 0, cats: {} });
  if (fromServer) totals.cats = server.cats;
  const breakdown = Object.entries(totals.cats).filter(([, v]) => v > 0.005).sort((a, b) => b[1] - a[1]);
  const maxBreak = Math.max(1, ...breakdown.map(b => b[1]));
  const toggle = (k) => setVisible(v => { const next = { ...v, [k]: !v[k] }; return Object.values(next).some(Boolean) ? next : v; });
  const curLabel = period === "dia" ? "Hoje" : period === "semana" ? "Esta semana" : "Este mês";

  return (
    <>
      <SectionTitle title="Relatórios" subtitle="A evolução dos ganhos, gastos e lucro" theme={theme} />
      {session?.mode === "cloud" && <div className="calc-badge">{fromServer ? "☁️ Calculado no servidor" : pending ? `⚠️ ${pending} lançamento(s) aguardando envio · calculado no aparelho` : "Calculado no aparelho"}</div>}
      <Segmented options={PERIODS} value={period} onChange={setPeriod} />

      {!hasData ? (
        <Card><Empty icon="📊" title="Sem dados ainda" text="Lance ganhos e despesas nas outras abas que o gráfico aparece aqui." /></Card>
      ) : (
        <>
          <div key={`sum-${period}`} className="stagger" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 8 }}>
            {SERIES.map(s => (
              <div key={s.key} className="card" style={st.miniCard}>
                <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color }} /><span style={st.miniLabel}>{s.label}</span>
                </div>
                <Money value={last[s.key]} style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text)", display: "block", whiteSpace: "nowrap" }} />
                <div style={{ marginTop: 4 }}><Delta cur={last[s.key]} prev={prev?.[s.key]} invert={s.key === "gastos"} /></div>
              </div>
            ))}
          </div>
          <div style={{ ...st.hint, marginBottom: 14 }}>{curLabel} <span style={{ color: "var(--text-2)" }}>({last.long})</span>{prev ? " · comparado com o anterior" : ""}</div>

          <Card>
            <CardTitle right={<span style={st.hint}>últimos {data.length} {data.length === 1 ? pinfo.label.toLowerCase() : pinfo.noun}</span>}>📈 Evolução</CardTitle>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
              {SERIES.map(s => (
                <button key={s.key} onClick={() => toggle(s.key)} className="chip" style={{ ...st.chip, opacity: visible[s.key] ? 1 : 0.42, borderColor: visible[s.key] ? `${s.color}77` : "var(--border-strong)" }}>
                  <svg width="14" height="4"><line x1="0" y1="2" x2="14" y2="2" stroke={s.color} strokeWidth="3" strokeDasharray={s.dash ? "4 3" : ""} strokeLinecap="round" /></svg>{s.label}
                </button>
              ))}
            </div>
            <LineChart data={data} visible={visible} animKey={`${period}-${data.length}-${Object.values(visible).join("")}`} />
            {data.length === 1 && <div style={{ ...st.hint, textAlign: "center", marginTop: 4 }}>Com mais {pinfo.noun} de registro a linha de evolução aparece.</div>}
            <button onClick={() => setShowTable(v => !v)} className="btn-ghost" style={st.ghostBtn}>{showTable ? "Ocultar tabela ▲" : "Ver em tabela ▼"}</button>
            {showTable && (
              <div className="fade-in" style={{ marginTop: 6 }}>
                <div style={{ ...st.tableRow, color: "var(--muted)", fontSize: 10, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700 }}>
                  <span style={{ flex: 1.2 }}>Período</span><span style={st.tCell}>Ganhos</span><span style={st.tCell}>Gastos</span><span style={st.tCell}>Lucro</span>
                </div>
                {[...data].reverse().map(d => (
                  <div key={d.key} style={st.tableRow}>
                    <span style={{ flex: 1.2, color: "var(--text)", fontWeight: 600 }}>{d.short}</span>
                    <span className="num" style={st.tCell}>{formatCompact(d.fat)}</span>
                    <span className="num" style={st.tCell}>{formatCompact(d.gastos)}</span>
                    <span className="num" style={{ ...st.tCell, color: d.lucro >= 0 ? "var(--emerald-text)" : "#EF4444", fontWeight: 700 }}>{formatCompact(d.lucro)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div style={st.statsGrid}>
            <StatCard icon="💵" label="Ganhos no período" money={totals.fat} color="#2DA66E" />
            <StatCard icon="💸" label="Gastos no período" money={totals.gastos} sub={totals.fat > 0 ? `${((totals.gastos / totals.fat) * 100).toFixed(0)}% dos ganhos` : "—"} color="#F0663F" />
            <StatCard icon="💰" label="Lucro no período" money={totals.lucro} sub={totals.fat > 0 ? `margem de ${((totals.lucro / totals.fat) * 100).toFixed(0)}%` : "—"} color="#4F8EF7" />
            <StatCard icon="📆" label={`Média por ${pinfo.label.toLowerCase()}`} money={totals.lucro / Math.max(1, data.length)} sub="de lucro" color="#E11D48" />
          </div>

          <Card>
            <CardTitle>💸 Para onde foi o dinheiro</CardTitle>
            {breakdown.length === 0 ? <div style={st.hint}>Nenhum gasto neste período.</div> : breakdown.map(([k, v]) => (
              <div key={k} style={{ marginBottom: 11 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <span style={st.barLabel}>{CAT_ICON[k] || "📦"} {k}</span>
                  <span className="num" style={st.barLabel}>{formatCurrency(v)} <span style={{ color: "var(--muted)" }}>· {((v / totals.gastos) * 100).toFixed(0)}%</span></span>
                </div>
                <Progress pct={(v / maxBreak) * 100} color="#F0663F" />
              </div>
            ))}
          </Card>
        </>
      )}
    </>
  );
}
