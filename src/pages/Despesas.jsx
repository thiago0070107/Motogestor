/* Tela Despesas: diárias, semanais e mensais. */
import { useEffect, useState } from "react";
import { Card, CardTitle, SectionTitle, StatCard } from "../components/Card";
import { Chips, DateField, Field, PrimaryButton, Segmented, TextField } from "../components/Formulario";
import { Empty, Row } from "../components/Lista";
import { fixedDailyToday } from "../lib/calculos";
import { CAT_ICON, DIARIA_CATS, FIXA_CATS } from "../lib/constantes";
import { daysInMonth, fmtDay, fmtFull, formatCurrency, num, todayIso } from "../lib/formato";
import { st } from "../styles/estilos";

export function Despesas({ state, api, ledger, showToast, theme }) {
  const [freq, setFreq] = useState("diaria");
  const cats = freq === "diaria" ? DIARIA_CATS : FIXA_CATS;
  const [cat, setCat] = useState(DIARIA_CATS[0].key);
  const [valor, setValor] = useState("");
  const [date, setDate] = useState(todayIso());
  const [nota, setNota] = useState("");

  useEffect(() => { setCat((freq === "diaria" ? DIARIA_CATS : FIXA_CATS)[0].key); }, [freq]);

  const hoje = ledger.day(ledger.today);
  const fixasDia = fixedDailyToday(state.despesas);
  const v = num(valor);
  const perDay = freq === "semanal" ? v / 7 : freq === "mensal" ? v / daysInMonth(new Date()) : v;

  const add = () => {
    if (v <= 0) return showToast("Digite um valor", "error");
    api.add("despesas", { date, freq, cat, valor: v, nota: nota.trim() || undefined });
    setValor(""); setNota("");
    showToast(freq === "diaria" ? `− ${formatCurrency(v)} em ${cat}` : `Despesa ${freq} adicionada 📌`);
  };

  const list = state.despesas.filter(x => x.freq === freq).sort((a, b) => (b.date > a.date ? 1 : -1));
  const unit = freq === "semanal" ? "/semana" : freq === "mensal" ? "/mês" : "";

  return (
    <>
      <SectionTitle title="Despesas" subtitle="Separadas em diárias, semanais e mensais" theme={theme} />

      <div style={st.statsGrid}>
        <StatCard icon="🧮" label="Gastos hoje (total)" money={hoje.gastos} sub="inclui gasolina e moto" color="#EF4444" />
        <StatCard icon="📌" label="Custo fixo por dia" money={fixasDia} sub="semanais + mensais" color="#F0663F" />
      </div>

      <Segmented options={[{ key: "diaria", label: "Diárias" }, { key: "semanal", label: "Semanais" }, { key: "mensal", label: "Mensais" }]} value={freq} onChange={setFreq} />

      <Card key={freq} className="fade-in">
        <CardTitle>➕ {freq === "diaria" ? "Gasto do dia" : freq === "semanal" ? "Despesa semanal fixa" : "Despesa mensal fixa"}</CardTitle>
        <div style={{ ...st.hint, marginTop: -6, marginBottom: 12 }}>
          {freq === "diaria" ? "Gastos que acontecem no dia: almoço, lavagem, estacionamento…" :
            `Repete ${freq === "semanal" ? "toda semana" : "todo mês"} automaticamente e é dividida por dia no seu lucro, até você encerrar.`}
        </div>
        <label style={st.fieldLabel}>Categoria</label>
        <Chips options={cats} value={cat} onChange={setCat} />
        <Field label={freq === "diaria" ? "Valor" : `Valor ${freq === "semanal" ? "por semana" : "por mês"}`} prefix="R$" value={valor} onChange={setValor} placeholder="0,00" big
          hint={freq !== "diaria" && v > 0 ? <>≈ <span className="num" style={{ color: "var(--danger-text)" }}>{formatCurrency(perDay)}</span> por dia no seu lucro</> : null} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <DateField label={freq === "diaria" ? "Data" : "Começa em"} value={date} onChange={setDate} />
          <TextField label="Obs. (opcional)" value={nota} onChange={setNota} placeholder={freq === "diaria" ? "ex: marmita" : "ex: banco X"} />
        </div>
        <PrimaryButton onClick={add} style={{ marginBottom: 0 }}>Adicionar despesa</PrimaryButton>
      </Card>

      <Card>
        <CardTitle right={<span style={st.hint}>{list.length}</span>}>{freq === "diaria" ? "🧾 Gastos lançados" : "📌 Despesas fixas"}</CardTitle>
        {list.length === 0 ? <Empty icon="🧾" title="Nenhuma despesa aqui" text="Adicione no formulário acima." /> :
          list.slice(0, 40).map(x => {
            const ended = x.end && x.end < ledger.today;
            return freq === "diaria" ? (
              <Row key={x.id} icon={CAT_ICON[x.cat] || "📦"} title={x.cat} sub={`${fmtDay(x.date)}${x.nota ? " · " + x.nota : ""}`}
                value={`−${formatCurrency(x.valor)}`} valueColor="var(--danger-text)" onDelete={() => { api.remove("despesas", x.id); showToast("Despesa removida", "error"); }} />
            ) : (
              <div key={x.id} style={{ ...st.listRow, alignItems: "flex-start", opacity: ended ? 0.55 : 1 }}>
                <div style={{ display: "flex", gap: 11, minWidth: 0 }}>
                  <div style={st.rowIcon}>{CAT_ICON[x.cat] || "📌"}</div>
                  <div>
                    <div style={st.rowTitle}>{x.cat}{x.nota ? <span style={{ color: "var(--muted)", fontWeight: 500 }}> · {x.nota}</span> : null}</div>
                    <div style={st.rowSub}>desde {fmtFull(x.date)}{x.end ? ` · encerrada em ${fmtFull(x.end)}` : ""}</div>
                    <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                      {ended
                        ? <button className="mini-btn" style={st.miniBtn} onClick={() => { api.update("despesas", x.id, { end: undefined }); showToast("Despesa reativada"); }}>↺ Reativar</button>
                        : <button className="mini-btn" style={st.miniBtn} onClick={() => { api.update("despesas", x.id, { end: ledger.today }); showToast("Despesa encerrada hoje"); }}>⏹ Encerrar</button>}
                      <button className="mini-btn" style={{ ...st.miniBtn, color: "var(--danger-text)" }} onClick={() => { api.remove("despesas", x.id); showToast("Despesa excluída", "error"); }}>Excluir</button>
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div className="num" style={{ fontWeight: 700, color: "var(--danger-text)" }}>{formatCurrency(x.valor)}<span style={{ fontSize: 10, color: "var(--muted)" }}>{unit}</span></div>
                  <div className="num" style={st.rowSub}>≈ {formatCurrency(x.freq === "semanal" ? x.valor / 7 : x.valor / daysInMonth(new Date()))}/dia</div>
                  {!ended && <div style={{ ...st.badgeSoft, marginTop: 6 }}>ativa</div>}
                </div>
              </div>
            );
          })}
      </Card>
      <div style={{ ...st.hint, textAlign: "center", marginBottom: 14 }}>⛽ Gasolina e 🔧 manutenção entram sozinhas pelas abas Gasolina e Moto.</div>
    </>
  );
}
