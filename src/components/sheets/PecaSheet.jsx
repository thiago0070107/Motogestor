/* Painel de uma peça: média aprendida, modo de aviso e histórico de trocas. */
import { useEffect, useState } from "react";
import { Field, PrimaryButton, Segmented } from "../Formulario";
import { Row } from "../Lista";
import { Sheet } from "../Sheet";
import { itemStatus } from "../../lib/calculos";
import { ITEM_BY_KEY } from "../../lib/constantes";
import { fmtFull, formatCurrency, num } from "../../lib/formato";
import { st } from "../../styles/estilos";

export function ItemSheet({ itemKey, onClose, state, setIntervalo, kmInfo, showToast, onRegister }) {
  const item = itemKey ? ITEM_BY_KEY[itemKey] : null;
  const s0 = item ? itemStatus(state, item, kmInfo) : null;
  const [modo, setModo] = useState("auto");
  const [kmFix, setKmFix] = useState("");
  useEffect(() => {
    if (!s0) return;
    setModo(s0.modo);
    setKmFix(String((state.intervalos || {})[itemKey]?.km || s0.learned || item.km));
  }, [itemKey]);
  if (!item) return null;
  const save = () => {
    const k = num(kmFix);
    if (modo === "fixo" && k < 100) return showToast("Digite o intervalo em km", "error");
    setIntervalo(itemKey, modo === "fixo" ? { modo, km: k } : { modo });
    showToast("Intervalo salvo ✓"); onClose();
  };
  const hist = [...s0.hist].reverse();
  return (
    <Sheet open onClose={onClose} title={`${item.icon} ${item.label}`}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
        <div style={st.miniCard}><div style={st.miniLabel}>Sua média</div><div className="num" style={st.miniVal}>{s0.learned ? `${s0.learned.toLocaleString("pt-BR")} km` : "—"}</div></div>
        <div style={st.miniCard}><div style={st.miniLabel}>Dura ~</div><div className="num" style={st.miniVal}>{s0.learnedDays ? `${s0.learnedDays} dias` : "—"}</div></div>
        <div style={st.miniCard}><div style={st.miniLabel}>Custo médio</div><div className="num" style={st.miniVal}>{s0.avgCost ? formatCurrency(s0.avgCost) : "—"}</div></div>
      </div>
      {!s0.learned && <div style={{ ...st.hint, marginBottom: 12 }}>Registre pelo menos 2 trocas para o app aprender o seu intervalo real.</div>}

      <label style={st.fieldLabel}>Como avisar a próxima troca</label>
      <Segmented options={[{ key: "auto", label: "Automático" }, { key: "fixo", label: "Km fixo" }, { key: "desgaste", label: "Desgaste" }]} value={modo} onChange={setModo} />
      <div style={{ ...st.hint, marginTop: -6, marginBottom: 12 }}>
        {modo === "auto" && <>Usa a média das suas trocas{s0.learned ? ` (${s0.learned.toLocaleString("pt-BR")} km)` : ` — até lá, ${item.km.toLocaleString("pt-BR")} km`}.</>}
        {modo === "fixo" && <>Você define: ex. óleo sempre a cada 2.000 km.</>}
        {modo === "desgaste" && <>Sem km fixo: o app só lembra de verificar o desgaste perto da sua média.</>}
      </div>
      {modo === "fixo" && <Field label="Trocar a cada" suffix="km" value={kmFix} onChange={setKmFix} big />}
      <PrimaryButton onClick={save}>Salvar</PrimaryButton>
      <button className="btn" style={st.secondaryBtn} onClick={() => onRegister(itemKey)}>🔧 Registrar uma troca agora</button>

      {hist.length > 0 && (
        <>
          <div style={{ ...st.fieldLabel, marginTop: 16 }}>Histórico</div>
          {hist.map((m, i) => {
            const prev = hist[i + 1];
            return <Row key={m.id} icon={item.icon} title={<span className="num">{m.km.toLocaleString("pt-BR")} km</span>}
              sub={<>{fmtFull(m.date)}{prev ? <> · <span className="num">+{(m.km - prev.km).toLocaleString("pt-BR")} km</span> depois da anterior</> : ""}</>}
              value={m.valor ? formatCurrency(m.valor) : "grátis"} valueColor="var(--brand-text)" />;
          })}
        </>
      )}
    </Sheet>
  );
}
