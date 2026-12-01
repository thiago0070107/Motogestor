/* Painel para atualizar o km do odômetro. */
import { useEffect, useState } from "react";
import { Field, PrimaryButton } from "../Formulario";
import { Sheet } from "../Sheet";
import { num, todayIso } from "../../lib/formato";
import { st } from "../../styles/estilos";

export function KmSheet({ open, onClose, kmInfo, api, showToast }) {
  const [km, setKm] = useState("");
  useEffect(() => { if (open) setKm(kmInfo.known ? String(kmInfo.km) : ""); }, [open]);
  const save = () => {
    const k = num(km);
    if (k <= 0) return showToast("Digite o km do painel", "error");
    if (kmInfo.lastReading && k < kmInfo.lastReading.km) return showToast(`Menor que o último registro (${kmInfo.lastReading.km.toLocaleString("pt-BR")} km)`, "error");
    api.add("odometro", { date: todayIso(), km: k });
    showToast("Km atualizado 🏍️"); onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="🏍️ Km atual da moto">
      <div style={{ ...st.hint, marginBottom: 12 }}>Olhe o painel da moto e digite o número do odômetro. Com isso os alertas de troca ficam certinhos.</div>
      <Field label="Odômetro agora" suffix="km" value={km} onChange={setKm} placeholder="Ex: 45200" big />
      {kmInfo.known && (
        <div style={{ ...st.hint, marginTop: -6, marginBottom: 14 }}>
          Estimativa do app: <span className="num" style={{ color: "var(--brand-text)" }}>{kmInfo.km.toLocaleString("pt-BR")} km</span>
          {kmInfo.kmPerDay ? <> · você roda ~<span className="num">{Math.round(kmInfo.kmPerDay)}</span> km/dia</> : null}
        </div>
      )}
      <PrimaryButton onClick={save}>Salvar km</PrimaryButton>
    </Sheet>
  );
}
