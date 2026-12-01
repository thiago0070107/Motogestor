/* Painel para editar as metas diária, semanal e mensal. */
import { useEffect, useState } from "react";
import { Field, PrimaryButton } from "../Formulario";
import { Sheet } from "../Sheet";
import { num } from "../../lib/formato";

export function GoalsSheet({ open, onClose, state, setState, showToast }) {
  const [g, setG] = useState(state.goals);
  useEffect(() => { if (open) setG(state.goals); }, [open]);
  return (
    <Sheet open={open} onClose={onClose} title="🎯 Minhas metas">
      {[{ key: "diaria", label: "Meta diária" }, { key: "semanal", label: "Meta semanal" }, { key: "mensal", label: "Meta mensal" }].map(f => (
        <Field key={f.key} label={f.label} prefix="R$" value={String(g[f.key] ?? "")} onChange={v => setG({ ...g, [f.key]: v })} />
      ))}
      <PrimaryButton onClick={() => {
        setState(s => ({ ...s, goals: { diaria: num(g.diaria), semanal: num(g.semanal), mensal: num(g.mensal) } }));
        showToast("Metas atualizadas 🎯"); onClose();
      }}>Salvar metas</PrimaryButton>
    </Sheet>
  );
}
