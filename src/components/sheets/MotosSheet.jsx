/* Seção Minhas motos (cadastrar e trocar a moto em uso). */
import { useState } from "react";
import { PrimaryButton, TextField } from "../Formulario";
import { uid } from "../../lib/formato";
import { st } from "../../styles/estilos";

export function MotosSection({ state, setState, showToast }) {
  const [adding, setAdding] = useState(false);
  const [apelido, setApelido] = useState("");
  const [modelo, setModelo] = useState("");
  const [placa, setPlaca] = useState("");
  const motos = state.motos || [];
  const usar = (id) => {
    setState(s => ({ ...s, motoAtiva: id, motos: (s.motos || []).map(m => ({ ...m, principal: m.id === id })) }));
    showToast("Moto em uso trocada 🏍️");
  };
  const add = () => {
    if (apelido.trim().length < 1) return showToast("Dê um nome para a moto", "error");
    const p = placa.trim().toUpperCase();
    if (p && !/^[A-Z]{3}-?[0-9][A-Z0-9][0-9]{2}$/.test(p)) return showToast("Placa inválida (ex: ABC1D23)", "error");
    setState(s => ({ ...s, motos: [...(s.motos || []), { id: uid(), apelido: apelido.trim(), modelo: modelo.trim() || undefined, placa: p || undefined, principal: false, ativa: true }] }));
    setApelido(""); setModelo(""); setPlaca(""); setAdding(false);
    showToast("Moto adicionada ✓");
  };
  return (
    <div style={{ marginTop: 16 }}>
      <div style={st.fieldLabel}>🏍️ Minhas motos</div>
      {motos.map(m => (
        <div key={m.id} style={st.listRow}>
          <div style={{ minWidth: 0 }}>
            <div style={st.rowTitle}>{m.apelido}</div>
            <div style={st.rowSub}>{[m.modelo, m.placa].filter(Boolean).join(" · ") || "sem modelo/placa"}</div>
          </div>
          {m.id === state.motoAtiva
            ? <span style={{ ...st.badgeSoft }}>em uso</span>
            : <button className="mini-btn" style={st.miniBtn} onClick={() => usar(m.id)}>Usar esta</button>}
        </div>
      ))}
      {adding ? (
        <div className="fade-in" style={{ marginTop: 12 }}>
          <TextField label="Nome" value={apelido} onChange={setApelido} placeholder="ex: Titan reserva" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <TextField label="Modelo" value={modelo} onChange={setModelo} placeholder="ex: CG 160" />
            <TextField label="Placa" value={placa} onChange={setPlaca} placeholder="ABC1D23" />
          </div>
          <PrimaryButton onClick={add}>Salvar moto</PrimaryButton>
        </div>
      ) : (
        <button className="btn" style={{ ...st.secondaryBtn, marginTop: 10 }} onClick={() => setAdding(true)}>➕ Adicionar moto</button>
      )}
    </div>
  );
}
