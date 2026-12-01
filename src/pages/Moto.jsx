/* Tela Moto: km atual, situação das peças e registro de manutenções. */
import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { StaleKm } from "../components/Alertas";
import { Card, CardTitle, Progress, SectionTitle } from "../components/Card";
import { Chips, DateField, Field, PrimaryButton, TextField } from "../components/Formulario";
import { ItemSheet } from "../components/sheets/PecaSheet";
import { itemStatus, suggestDays } from "../lib/calculos";
import { ITEM_BY_KEY, KM_SCHEDULE, MAINTENANCE_ITEMS, STATUS_UI } from "../lib/constantes";
import { fmtFull, formatCurrency, num, prefersReduced, todayIso, uid } from "../lib/formato";
import { compressImage, savePhoto } from "../lib/fotos";
import { st } from "../styles/estilos";

export function Moto({ state, setState, setIntervalo, api, showToast, kmInfo, statuses, openKm }) {
  const [item, setItem] = useState("oleo");
  const [km, setKm] = useState("");
  const [valor, setValor] = useState("");
  const [dias, setDias] = useState("");
  const [diasTouched, setDiasTouched] = useState(false);
  const [date, setDate] = useState(todayIso());
  const [nota, setNota] = useState("");
  const [foto, setFoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const [cfgItem, setCfgItem] = useState(null);
  const fileRef = useRef();
  const formRef = useRef();

  const itemObj = ITEM_BY_KEY[item];
  const stObj = itemObj.km > 0 ? itemStatus(state, itemObj, kmInfo) : null;
  const kmPerDay = kmInfo.kmPerDay || 100;
  const autoDays = stObj
    ? Math.max(1, Math.min(365, suggestDays(stObj) || Math.round(stObj.interval / kmPerDay)))
    : 30;
  const autoWhy = stObj
    ? (stObj.learnedDays ? `pela sua média de ${stObj.learnedDays} dias entre trocas`
      : `${stObj.interval.toLocaleString("pt-BR")} km ÷ ~${Math.round(kmPerDay)} km/dia${kmInfo.kmPerDay ? "" : " (média padrão)"}`)
    : "padrão para outros serviços";

  useEffect(() => { if (!diasTouched) setDias(String(autoDays)); }, [item, autoDays, diasTouched]);
  useEffect(() => { setDiasTouched(false); }, [item]);

  const onPhoto = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    try { setFoto(await compressImage(f)); showToast("Foto anexada 📷"); }
    catch { showToast("Não consegui abrir a foto", "error"); }
    setBusy(false);
  };

  const pick = (k) => { setItem(k); formRef.current?.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "start" }); };

  const save = async () => {
    const K = num(km), V = num(valor), D = Math.max(1, Math.round(num(dias) || 1));
    if (K <= 0) return showToast("Digite o km do odômetro", "error");
    const entry = { date, item, km: K, valor: V, rateioDias: D, nota: nota.trim() || undefined };
    if (foto) { const fotoId = "f_" + uid(); entry.fotoId = fotoId; await savePhoto(fotoId, foto); }
    api.add("manutencoes", entry);
    setKm(""); setValor(""); setNota(""); setFoto(null); setDiasTouched(false);
    showToast(`${itemObj.label} registrada 🔧`);
  };

  const V = num(valor), D = Math.max(1, Math.round(num(dias) || 1));
  const nextMilestone = KM_SCHEDULE.find(s => s.km > kmInfo.km);
  const order = { overdue: 0, soon: 1, ok: 2, none: 3 };
  const sorted = [...statuses].sort((a, b) => order[a.status] - order[b.status] || (a.remaining ?? 1e9) - (b.remaining ?? 1e9));

  return (
    <>
      <SectionTitle title="Moto" subtitle="O app aprende com as suas trocas e avisa na hora certa" />

      <Card className="ruby-card km-hero">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
          <div>
            <div style={st.eyebrow}>Km atual {kmInfo.source && kmInfo.source !== "odometro" ? "(estimado)" : ""}</div>
            <div className="num display" style={{ fontSize: 32, fontWeight: 800, color: "#fff", marginTop: 2, letterSpacing: -1 }}>
              {kmInfo.known ? <>{kmInfo.km.toLocaleString("pt-BR")} <span style={{ fontSize: 16, color: "var(--brand-text)" }}>km</span></> : "—"}
            </div>
          </div>
          <button onClick={openKm} className="btn white-btn" style={{ marginTop: 4 }}><Pencil size={13} /> Atualizar</button>
        </div>
        <div style={{ ...st.hint, marginTop: 6, color: "var(--text-3)" }}>
          {!kmInfo.known ? "Informe o odômetro para começar a receber alertas." :
            <>Último registro <span className="num">{kmInfo.lastReading.km.toLocaleString("pt-BR")}</span> km em {fmtFull(kmInfo.lastReading.date)}
              {kmInfo.extra > 0 && <> + <span className="num">{kmInfo.extra.toLocaleString("pt-BR")}</span> km {kmInfo.source === "abastecimentos" ? "dos abastecimentos" : "pela sua média diária"}</>}</>}
        </div>
        {kmInfo.kmPerDay && <div className="km-rate"><span>⚡</span> Você roda ~<b className="num">{Math.round(kmInfo.kmPerDay)} km/dia</b> · ~<b className="num">{Math.round(kmInfo.kmPerDay * 7).toLocaleString("pt-BR")} km/semana</b></div>}
      </Card>

      {kmInfo.known && kmInfo.stale && <StaleKm kmInfo={kmInfo} openKm={openKm} />}

      <Card>
        <CardTitle right={<span style={st.hint}>toque para ajustar</span>}>🩺 Situação das peças</CardTitle>
        {sorted.map(s => {
          const ui = STATUS_UI[s.status];
          const wear = s.modo === "desgaste";
          return (
            <div key={s.item.key} className="tap part-row" onClick={() => setCfgItem(s.item.key)} style={st.partRow}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 650 }}>{s.item.icon} {s.item.label}</span>
                <span className={`status-pill ${s.status}`} style={{ color: ui.color, borderColor: ui.color + "55", background: ui.color + "14" }}>{wear && s.status !== "none" ? (s.status === "ok" ? "Em dia" : "Verificar") : ui.label}</span>
              </div>
              <Progress pct={s.pct} color={s.status === "none" ? "var(--border-strong)" : s.status === "ok" ? "linear-gradient(90deg,#E11D48,#FB7185)" : ui.color} />
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, gap: 8 }}>
                <span style={st.rowSub}>
                  a cada <span className="num">{s.interval.toLocaleString("pt-BR")}</span> km · {s.src === "fixo" ? "fixo" : s.src === "media" ? `sua média (${s.count} trocas)` : wear ? "referência" : "padrão"}
                </span>
                <span className="num" style={{ ...st.rowSub, color: s.status === "overdue" ? "#EF4444" : "var(--text-3)", whiteSpace: "nowrap" }}>
                  {s.status === "none" ? "—" : s.remaining <= 0 ? `passou ${Math.abs(s.remaining).toLocaleString("pt-BR")} km` : `faltam ${s.remaining.toLocaleString("pt-BR")} km${s.daysLeft !== null ? ` · ~${s.daysLeft}d` : ""}`}
                </span>
              </div>
            </div>
          );
        })}
      </Card>

      <div ref={formRef} style={{ scrollMarginTop: 90 }} />
      <Card>
        <CardTitle>🔧 Registrar troca / serviço</CardTitle>
        <label style={st.fieldLabel}>O que foi feito</label>
        <Chips options={MAINTENANCE_ITEMS.map(i => ({ key: i.key, label: i.label, icon: i.icon }))} value={item} onChange={setItem} />

        <label style={st.fieldLabel}>Km do odômetro na troca</label>
        <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
          <div className="field" style={{ ...st.inputWrapper, flex: 1 }}>
            <input inputMode="decimal" value={km} onChange={e => setKm(e.target.value)} placeholder={kmInfo.known ? `≈ ${kmInfo.km}` : "Ex: 45200"} style={{ ...st.input, fontSize: 20, padding: "12px 10px" }} />
            <span style={st.inputSuffix}>km</span>
          </div>
          <button onClick={() => fileRef.current?.click()} className="btn photo-btn" style={st.photoBtn} disabled={busy}>
            {foto ? <img src={foto} alt="Foto do odômetro" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 10 }} /> : <><span style={{ fontSize: 20 }}>📷</span><span style={{ fontSize: 9.5, fontWeight: 700 }}>{busy ? "..." : "Foto"}</span></>}
          </button>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={onPhoto} style={{ display: "none" }} />
        </div>
        <div style={{ ...st.hint, marginBottom: 14 }}>
          {foto ? <>📷 Foto anexada — confira o km nela · <span className="tap" style={{ color: "var(--danger-text)", cursor: "pointer" }} onClick={() => setFoto(null)}>remover</span></>
            : kmInfo.known ? <span className="tap" style={{ color: "var(--brand-text)", cursor: "pointer" }} onClick={() => setKm(String(kmInfo.km))}>Usar km estimado ({kmInfo.km.toLocaleString("pt-BR")})</span> : "Tire foto do painel como comprovante."}
        </div>

        <Field label="Valor gasto" prefix="R$" value={valor} onChange={setValor} placeholder="0 se foi grátis" big />

        <label style={st.fieldLabel}>Dividir esse gasto no lucro em</label>
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
          <button className="step-btn" onClick={() => { setDiasTouched(true); setDias(String(Math.max(1, D - 1))); }}>−</button>
          <div className="field" style={{ ...st.inputWrapper, flex: 1 }}>
            <input inputMode="numeric" value={dias} onChange={e => { setDiasTouched(true); setDias(e.target.value.replace(/\D/g, "")); }} style={{ ...st.input, textAlign: "center", fontSize: 20 }} />
            <span style={st.inputSuffix}>dias</span>
          </div>
          <button className="step-btn" onClick={() => { setDiasTouched(true); setDias(String(D + 1)); }}>+</button>
        </div>
        <div style={{ ...st.hint, marginBottom: 14 }}>
          {diasTouched
            ? <>Ajustado por você · <span className="tap" style={{ color: "var(--brand-text)", cursor: "pointer" }} onClick={() => setDiasTouched(false)}>voltar para automático ({autoDays} dias)</span></>
            : <>⚡ Automático: {autoWhy}</>}
          {V > 0 && <> · ≈ <span className="num" style={{ color: "var(--brand-text)" }}>{formatCurrency(V / D)}</span>/dia</>}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <DateField value={date} onChange={setDate} />
          <TextField label="Oficina / obs." value={nota} onChange={setNota} placeholder="ex: Oficina do Zé" />
        </div>
        <PrimaryButton onClick={save} style={{ marginBottom: 0 }}>Salvar manutenção</PrimaryButton>
      </Card>

      <Card>
        <button onClick={() => setShowTable(v => !v)} className="btn-ghost" style={{ ...st.ghostBtn, padding: 0, display: "flex", justifyContent: "space-between", alignItems: "center", color: "var(--text)" }}>
          <span style={st.cardTitle}>📋 Tabela de referência por km</span>
          <span className="chev" style={{ transform: showTable ? "rotate(180deg)" : "none" }}>▾</span>
        </button>
        {showTable && (
          <div className="fade-in" style={{ marginTop: 14 }}>
            <div style={{ ...st.hint, marginBottom: 14 }}>Referência geral para motos 125–160cc. Os alertas usam os SEUS intervalos.</div>
            {KM_SCHEDULE.map((m, idx) => {
              const isPast = kmInfo.km >= m.km, isNext = nextMilestone?.km === m.km;
              return (
                <div key={m.km} style={{ display: "flex", gap: 12, marginBottom: 14 }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 28, flexShrink: 0 }}>
                    <div className={isNext ? "pulse" : ""} style={{ width: 28, height: 28, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, background: isNext ? "#E11D48" : isPast ? "#BE123C" : "var(--input)", color: isNext || isPast ? "#fff" : "var(--muted)" }}>{isPast && !isNext ? "✓" : isNext ? "→" : idx + 1}</div>
                    {idx < KM_SCHEDULE.length - 1 && <div style={{ width: 2, flex: 1, minHeight: 12, background: isPast ? "#E11D4855" : "var(--border-strong)", marginTop: 4, borderRadius: 2 }} />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="num" style={{ fontSize: 14, fontWeight: 700, marginBottom: 4, color: isNext ? "var(--brand-text)" : isPast ? "var(--brand-text)" : "var(--text-3)" }}>{m.km.toLocaleString("pt-BR")} km</div>
                    {m.items.map((t, i) => <div key={i} style={{ fontSize: 12.5, color: isPast && !isNext ? "var(--muted)" : "var(--text-2)", lineHeight: 1.5 }}>{t}</div>)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <div style={{ ...st.hint, textAlign: "center", marginBottom: 14 }}>📅 Todas as trocas ficam na <strong style={{ color: "var(--brand-text)" }}>Agenda → Revisões</strong>.</div>

      <ItemSheet itemKey={cfgItem} onClose={() => setCfgItem(null)} state={state} setIntervalo={setIntervalo} kmInfo={kmInfo} showToast={showToast} onRegister={(k) => { setCfgItem(null); setTimeout(() => pick(k), 250); }} />
    </>
  );
}
