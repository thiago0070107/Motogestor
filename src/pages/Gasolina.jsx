/* Tela Gasolina: litros, valor, km rodados e consumo. */
import { useState } from "react";
import { Card, CardTitle, SectionTitle, StatCard } from "../components/Card";
import { DateField, Field, PrimaryButton } from "../components/Formulario";
import { Empty } from "../components/Lista";
import { fmtDay, fmtNum, formatCurrency, num, todayIso } from "../lib/formato";
import { st } from "../styles/estilos";

export function Gasolina({ state, api, showToast, theme, ledger }) {
  const [litros, setLitros] = useState("");
  const [valor, setValor] = useState("");
  const [km, setKm] = useState("");
  const [date, setDate] = useState(todayIso());
  const [kmEdit, setKmEdit] = useState({});

  const L = num(litros), V = num(valor), K = num(km);
  const preview = [
    { label: "Preço/litro", v: L > 0 && V > 0 ? formatCurrency(V / L) : "—" },
    { label: "Consumo",     v: L > 0 && K > 0 ? `${fmtNum(K / L)} km/L` : "—" },
    { label: "Custo/km",    v: V > 0 && K > 0 ? formatCurrency(V / K) : "—" },
  ];

  const add = () => {
    if (V <= 0) return showToast("Informe quantos reais abasteceu", "error");
    api.add("abastecimentos", { date, litros: L, valor: V, km: K });
    setLitros(""); setValor(""); setKm("");
    showToast(`Abastecimento de ${formatCurrency(V)} registrado ⛽`);
  };

  const list = [...state.abastecimentos].sort((a, b) => (b.date > a.date ? 1 : -1));
  const valid = list.filter(a => a.km > 0 && a.litros > 0);
  const kmL = valid.length ? valid.reduce((s, a) => s + a.km, 0) / valid.reduce((s, a) => s + a.litros, 0) : 0;
  const withKm = list.filter(a => a.km > 0);
  const cpk = withKm.length ? withKm.reduce((s, a) => s + a.valor, 0) / withKm.reduce((s, a) => s + a.km, 0) : 0;
  const monthPrefix = ledger.today.slice(0, 7);
  const monthList = list.filter(a => a.date.startsWith(monthPrefix));
  const monthValor = monthList.reduce((s, a) => s + a.valor, 0);
  const monthLitros = monthList.reduce((s, a) => s + a.litros, 0);

  return (
    <>
      <SectionTitle title="Gasolina" subtitle="Quanto colocou, quanto pagou e quanto rodou" theme={theme} />

      <Card>
        <CardTitle>⛽ Novo abastecimento</CardTitle>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Field label="🛢️ Litros" suffix="L" value={litros} onChange={setLitros} placeholder="Ex: 8,5" big />
          <Field label="💵 Valor pago" prefix="R$" value={valor} onChange={setValor} placeholder="Ex: 50" big />
        </div>
        <Field label="🛣️ Km rodados com esse tanque" suffix="km" value={km} onChange={setKm} placeholder="Ex: 320" big
          hint="Não sabe ainda? Deixe em branco e preencha depois na lista abaixo." />
        <div style={st.previewRow}>
          {preview.map(p => (
            <div key={p.label} style={st.previewCell}>
              <div style={st.miniLabel}>{p.label}</div>
              <div className="num" style={{ fontWeight: 700, fontSize: 14, marginTop: 3, color: p.v === "—" ? "var(--muted)" : "var(--brand-text)" }}>{p.v}</div>
            </div>
          ))}
        </div>
        <DateField value={date} onChange={setDate} />
        <PrimaryButton onClick={add} style={{ marginBottom: 0 }}>Registrar abastecimento</PrimaryButton>
      </Card>

      <div style={st.statsGrid}>
        <StatCard icon="🏍️" label="Consumo médio" value={kmL ? `${fmtNum(kmL)} km/L` : "—"} sub="todos os tanques" color="var(--emerald-text)" />
        <StatCard icon="📍" label="Custo por km" value={cpk ? formatCurrency(cpk) : "—"} sub="média" color="#FB7185" />
        <StatCard icon="💵" label="Gasto no mês" money={monthValor} sub={`${monthList.length} abastecimento${monthList.length === 1 ? "" : "s"}`} color="#EF4444" />
        <StatCard icon="🛢️" label="Litros no mês" value={`${fmtNum(monthLitros)} L`} sub={monthLitros > 0 ? `média ${formatCurrency(monthValor / monthLitros)}/L` : "—"} color="#E11D48" />
      </div>

      <Card>
        <CardTitle right={<span style={st.hint}>{list.length}</span>}>🧾 Histórico de abastecimentos</CardTitle>
        {list.length === 0 ? <Empty icon="⛽" title="Nenhum abastecimento" text="Registre o primeiro no formulário acima." /> :
          list.slice(0, 40).map(a => (
            <div key={a.id} style={{ ...st.listRow, flexDirection: "column", alignItems: "stretch", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                  <div style={st.rowIcon}>⛽</div>
                  <div>
                    <div style={st.rowTitle}>{fmtDay(a.date)}</div>
                    <div style={st.rowSub} className="num">{a.litros > 0 ? `${fmtNum(a.litros)} L · ${formatCurrency(a.valor / a.litros)}/L` : "litros não informados"}</div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div className="num" style={{ fontWeight: 700, color: "var(--brand-text)" }}>{formatCurrency(a.valor)}</div>
                  <button onClick={() => { api.remove("abastecimentos", a.id); showToast("Abastecimento removido", "error"); }} className="btn-ghost" style={st.iconBtn}>✕</button>
                </div>
              </div>
              {a.km > 0 ? (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", paddingLeft: 47 }}>
                  <span style={st.tag}>🛣️ <span className="num">{fmtNum(a.km, 0)} km</span></span>
                  {a.litros > 0 && <span style={st.tag}>🏍️ <span className="num">{fmtNum(a.km / a.litros)} km/L</span></span>}
                  <span style={st.tag}>📍 <span className="num">{formatCurrency(a.valor / a.km)}/km</span></span>
                </div>
              ) : (
                <div style={{ display: "flex", gap: 8, paddingLeft: 47 }}>
                  <div className="field" style={{ ...st.inputWrapper, flex: 1 }}>
                    <input inputMode="decimal" value={kmEdit[a.id] || ""} onChange={e => setKmEdit({ ...kmEdit, [a.id]: e.target.value })} placeholder="Km rodados com esse tanque" style={{ ...st.input, fontSize: 13, padding: "8px 10px" }} />
                    <span style={st.inputSuffix}>km</span>
                  </div>
                  <button className="mini-btn" style={{ ...st.miniBtn, background: "var(--accent)", color: "#fff", borderColor: "transparent" }} onClick={() => {
                    const k = num(kmEdit[a.id]); if (k <= 0) return;
                    api.update("abastecimentos", a.id, { km: k }); showToast("Km adicionado ✓");
                  }}>OK</button>
                </div>
              )}
            </div>
          ))}
      </Card>
    </>
  );
}
