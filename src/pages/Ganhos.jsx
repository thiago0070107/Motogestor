/* Tela Ganhos: lançamento por aplicativo e distribuição. */
import { useState } from "react";
import { Card, CardTitle, Progress, SectionTitle, StatCard } from "../components/Card";
import { Chips, DateField, Field, PrimaryButton, TextField } from "../components/Formulario";
import { Empty, Row } from "../components/Lista";
import { APPS, APP_COLORS, APP_TEXT_COLORS } from "../lib/constantes";
import { fmtDay, formatCurrency, num, startOfWeekIso, todayIso } from "../lib/formato";
import { st } from "../styles/estilos";

export function Ganhos({ state, api, ledger, showToast, theme }) {
  const [app, setApp] = useState(APPS[0]);
  const [valor, setValor] = useState("");
  const [date, setDate] = useState(todayIso());
  const [nota, setNota] = useState("");

  const add = () => {
    const v = num(valor);
    if (v <= 0) return showToast("Digite um valor", "error");
    api.add("ganhos", { date, app, valor: v, nota: nota.trim() || undefined });
    setValor(""); setNota("");
    showToast(`+ ${formatCurrency(v)} no ${app} 💰`);
  };

  const dayList = state.ganhos.filter(g => g.date === date);
  const total = dayList.reduce((a, g) => a + g.valor, 0);
  const byApp = {};
  dayList.forEach(g => { byApp[g.app] = (byApp[g.app] || 0) + g.valor; });
  const week = ledger.sumRange(startOfWeekIso(ledger.today), ledger.today);

  return (
    <>
      <SectionTitle title="Ganhos" subtitle="Lance cada corrida ou o total do app" theme={theme} />

      <Card>
        <CardTitle>➕ Novo ganho</CardTitle>
        <label style={st.fieldLabel}>Aplicativo</label>
        <Chips options={APPS.map(a => ({ key: a }))} value={app} onChange={setApp} color={o => ({ bg: APP_COLORS[o.key], fg: APP_TEXT_COLORS[o.key] })} />
        <Field label="Valor recebido" prefix="R$" value={valor} onChange={setValor} placeholder="0,00" big />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <DateField value={date} onChange={setDate} />
          <TextField label="Obs. (opcional)" value={nota} onChange={setNota} placeholder="ex: bônus" />
        </div>
        <PrimaryButton onClick={add} style={{ marginBottom: 0 }}>Adicionar ganho</PrimaryButton>
      </Card>

      <div style={st.statsGrid}>
        <StatCard icon="📅" label={date === ledger.today ? "Ganhos hoje" : `Ganhos ${fmtDay(date)}`} money={total} color="var(--emerald-text)" />
        <StatCard icon="🗓️" label="Ganhos na semana" money={week.ganhos} color="#2DA66E" />
      </div>

      {total > 0 && (
        <Card>
          <CardTitle>📊 Por aplicativo</CardTitle>
          {Object.entries(byApp).sort((a, b) => b[1] - a[1]).map(([a, v]) => (
            <div key={a} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                <span style={st.barLabel}>{a}</span>
                <span style={st.barLabel} className="num">{formatCurrency(v)} <span style={{ color: "var(--muted)" }}>· {((v / total) * 100).toFixed(0)}%</span></span>
              </div>
              <Progress pct={(v / total) * 100} color={APP_COLORS[a] === "#000000" ? "var(--muted)" : APP_COLORS[a]} />
            </div>
          ))}
        </Card>
      )}

      <Card>
        <CardTitle right={<span style={st.hint}>{dayList.length} lançamento{dayList.length === 1 ? "" : "s"}</span>}>🧾 {date === ledger.today ? "Lançamentos de hoje" : `Lançamentos de ${fmtDay(date)}`}</CardTitle>
        {dayList.length === 0 ? <Empty icon="🛵" title="Nada lançado ainda" text="Adicione seu primeiro ganho acima." /> :
          dayList.map(g => (
            <Row key={g.id} thumb={<div style={{ ...st.appDot, background: APP_COLORS[g.app] || "var(--border-strong)", color: APP_TEXT_COLORS[g.app] || "#fff" }}>{g.app.slice(0, 2)}</div>}
              title={g.app} sub={g.nota} value={`+${formatCurrency(g.valor)}`} valueColor="var(--emerald-text)"
              onDelete={() => { api.remove("ganhos", g.id); showToast("Ganho removido", "error"); }} />
          ))}
      </Card>
    </>
  );
}
