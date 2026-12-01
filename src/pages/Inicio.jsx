/* Tela Início: lucro real do dia, ações rápidas, metas e alertas. */
import { useState } from "react";
import { Award, CalendarDays, Fuel as FuelIcon, MinusCircle, Pencil, PlusCircle, Sparkles, TrendingUp, Wrench } from "lucide-react";
import { AlertLine, StaleKm } from "../components/Alertas";
import { Card, CardTitle, Progress } from "../components/Card";
import { Empty } from "../components/Lista";
import { Money } from "../components/Money";
import { GoalsSheet } from "../components/sheets/MetasSheet";
import { fixedDailyToday } from "../lib/calculos";
import { APP_COLORS, APP_TEXT_COLORS, MONTHS } from "../lib/constantes";
import { formatCurrency, parseIso, startOfWeekIso } from "../lib/formato";
import { st } from "../styles/estilos";

export function Inicio({ state, setState, ledger, kmInfo, alerts, setTab, theme, showToast, openKm }) {
  const [editGoals, setEditGoals] = useState(false);
  const hoje = ledger.day(ledger.today);
  const week = ledger.sumRange(startOfWeekIso(ledger.today), ledger.today);
  const monthStart = ledger.today.slice(0, 8) + "01";
  const month = ledger.sumRange(monthStart, ledger.today);
  const goalPct = (hoje.lucro / (state.goals.diaria || 1)) * 100;
  const fixasDia = fixedDailyToday(state.despesas);
  const bestApp = Object.entries(hoje.apps).sort((a, b) => b[1] - a[1])[0];


  const h = new Date().getHours();
  const greet = h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";

  const actions = [
    { icon: <PlusCircle size={24} />,  label: "Ganho",     tab: "earnings",    color: "#10B981" },
    { icon: <MinusCircle size={24} />, label: "Despesa",   tab: "expenses",    color: "#F43F5E" },
    { icon: <FuelIcon size={24} />,        label: "Abastecer", tab: "fuel",        color: "#F59E0B" },
    { icon: <Wrench size={24} />,      label: "Revisão",   tab: "maintenance", color: "#38BDF8" },
  ];

  return (
    <>
      <section className="ruby-card hero" onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`); }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <span className="ruby-eyebrow"><Sparkles size={14} /> Lucro real de hoje</span>
          <span className="ruby-date">{parseIso(ledger.today).getDate()} {MONTHS[parseIso(ledger.today).getMonth()]}</span>
        </div>
        <Money value={hoje.lucro} className="display ruby-value" />
        <div className="ruby-sub">
          <span className="ruby-gain num">+{formatCurrency(hoje.ganhos)} ganhos</span>
          <span style={{ opacity: .6 }}>•</span>
          <span className="num" style={{ color: "#FECDD3" }}>−{formatCurrency(hoje.gastos)} gastos</span>
        </div>
        {fixasDia > 0 && <div className="ruby-note">Inclui <span className="num">{formatCurrency(fixasDia)}</span> de despesas fixas divididas por dia</div>}
        <div className="ruby-goal tap" onClick={() => setEditGoals(true)}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, marginBottom: 7 }}>
            <span style={{ color: "rgba(255,228,230,.9)", fontWeight: 500 }}>Meta diária • <strong className="num">{formatCurrency(state.goals.diaria)}</strong> <Pencil size={11} style={{ opacity: .7 }} /></span>
            <span className="num" style={{ fontWeight: 800, color: "#6EE7B7" }}>{Math.max(0, goalPct).toFixed(0)}%</span>
          </div>
          <div className="ruby-track"><div className="progress-fill" style={{ width: `${Math.max(0, Math.min(100, goalPct))}%`, height: "100%", borderRadius: 99, background: "var(--emerald-text)" }} /></div>
        </div>
      </section>

      <div style={st.sectionLabel}>Ações rápidas</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 18 }}>
        {actions.map(a => (
          <button key={a.tab} onClick={() => setTab(a.tab)} className="action-btn" style={{ "--c": a.color }}>
            <span className="action-circle">{a.icon}</span>
            <span className="action-label">+ {a.label}</span>
          </button>
        ))}
      </div>

      <div style={st.statsGrid}>
        {[{ label: "Esta semana", v: week.lucro, goal: state.goals.semanal }, { label: "Este mês", v: month.lucro, goal: state.goals.mensal }].map(x => (
          <div key={x.label} className="card stat tap" onClick={() => setEditGoals(true)} style={{ ...st.statCard, textAlign: "left", cursor: "pointer" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={st.miniLabel}>{x.label}</span>{x.label === "Esta semana" ? <TrendingUp size={14} color="#10B981" /> : <CalendarDays size={14} className="brand-ico" />}</div>
            <Money value={x.v} style={{ fontSize: 17, fontWeight: 700, display: "block", margin: "4px 0 8px", color: x.v >= 0 ? "var(--text)" : "#EF4444" }} />
            <Progress pct={(x.v / (x.goal || 1)) * 100} color={x.v >= x.goal ? "var(--emerald-text)" : "var(--accent)"} />
            <div style={{ ...st.statSub, marginTop: 6 }}>meta <span className="num">{formatCurrency(x.goal)}</span></div>
          </div>
        ))}
      </div>

      {bestApp && (
        <Card onClick={() => setTab("earnings")}>
          <CardTitle><Award size={16} color="#F59E0B" /> Melhor app hoje</CardTitle>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div style={{ ...st.appBadge, background: APP_COLORS[bestApp[0]] || "var(--border-strong)", color: APP_TEXT_COLORS[bestApp[0]] || "#fff", border: bestApp[0] === "Uber Flash" ? "1px solid #333" : "none" }}>{bestApp[0]}</div>
            <div style={{ textAlign: "right" }}><div style={st.statSub}>Faturado</div><Money value={bestApp[1]} style={{ fontSize: 22, fontWeight: 800, color: "var(--emerald-text)" }} className="display" /></div>
          </div>
        </Card>
      )}

      {alerts.length > 0 && (
        <Card className="alert-card" onClick={() => setTab("maintenance")}>
          <CardTitle right={<span style={{ ...st.hint, color: "var(--brand-text)" }}>ver →</span>}>🔔 Hora de cuidar da moto</CardTitle>
          {alerts.map(a => <AlertLine key={a.item.key} s={a} />)}
        </Card>
      )}

      {kmInfo.known && kmInfo.stale && <StaleKm kmInfo={kmInfo} openKm={openKm} />}
      {!kmInfo.known && (
        <Card onClick={openKm} className="tap">
          <CardTitle>🏍️ Qual o km da sua moto?</CardTitle>
          <div style={st.hint}>Informe o odômetro uma vez e o app passa a calcular sozinho quando trocar óleo, relação e o resto.</div>
        </Card>
      )}

      {state.ganhos.length === 0 && state.despesas.length === 0 && (
        <Card>
          <Empty icon="🏁" title="Vamos começar!" text={<>Use os botões acima para lançar seu primeiro ganho, despesa ou abastecimento. Tudo vai direto para a Agenda e os Relatórios.</>} />
        </Card>
      )}

      <GoalsSheet open={editGoals} onClose={() => setEditGoals(false)} state={state} setState={setState} showToast={showToast} />
    </>
  );
}
