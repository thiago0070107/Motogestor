/* Campos de formulário, chips de seleção, seletor segmentado e botão principal. */
import { todayIso } from "../lib/formato";
import { st } from "../styles/estilos";

export function Field({ label, value, onChange, prefix, suffix, placeholder = "0", big, type = "text", hint }) {
  return (
    <div style={st.fieldGroup}>
      {label && <label style={st.fieldLabel}>{label}</label>}
      <div className="field" style={st.inputWrapper}>
        {prefix && <span style={st.inputPrefix}>{prefix}</span>}
        <input type={type} inputMode={type === "text" ? "decimal" : undefined} value={value} onChange={e => onChange(e.target.value)}
          placeholder={placeholder} style={{ ...st.input, ...(big ? { fontSize: 22, padding: "13px 10px" } : {}) }} />
        {suffix && <span style={st.inputSuffix}>{suffix}</span>}
      </div>
      {hint && <div style={{ ...st.hint, marginTop: 5 }}>{hint}</div>}
    </div>
  );
}

export function TextField({ label, value, onChange, placeholder }) {
  return (
    <div style={st.fieldGroup}>
      {label && <label style={st.fieldLabel}>{label}</label>}
      <div className="field" style={st.inputWrapper}>
        <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={{ ...st.input, fontFamily: "var(--font-body)", fontSize: 14 }} />
      </div>
    </div>
  );
}

export function DateField({ label = "Data", value, onChange }) {
  return (
    <div style={st.fieldGroup}>
      <label style={st.fieldLabel}>{label}</label>
      <div className="field" style={st.inputWrapper}>
        <input type="date" value={value} max={todayIso()} onChange={e => onChange(e.target.value || todayIso())} style={{ ...st.input, colorScheme: "dark", fontSize: 14 }} />
      </div>
    </div>
  );
}

export function Chips({ options, value, onChange, color }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 14 }}>
      {options.map(o => {
        const active = o.key === value;
        const c = color ? color(o) : null;
        return (
          <button key={o.key} onClick={() => onChange(o.key)} className={`chip-sel ${active && !c ? "on" : ""} ${active && c ? "on-brand" : ""}`}
            style={{
              ...st.chipSel,
              ...(c && active ? { background: c.bg, color: c.fg, borderColor: c.bg } : {}),
              ...(c && !active ? { borderLeft: `3px solid ${c.bg === "#000000" ? "var(--muted)" : c.bg}` } : {}),
            }}>
            {o.icon && <span>{o.icon}</span>}{o.label || o.key}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented({ options, value, onChange }) {
  const idx = Math.max(0, options.findIndex(o => o.key === value));
  return (
    <div style={st.segmented} role="tablist">
      <div className="seg-pill" style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${idx * 100}%)` }} />
      {options.map(o => (
        <button key={o.key} role="tab" aria-selected={o.key === value} onClick={() => onChange(o.key)} className="seg-btn"
          style={{ ...st.segBtn, color: o.key === value ? "#fff" : "var(--text-3)" }}>{o.label}</button>
      ))}
    </div>
  );
}

export function PrimaryButton({ children, onClick, disabled, style }) {
  return <button onClick={onClick} disabled={disabled} className="btn btn-primary" style={{ ...st.primaryBtn, ...(disabled ? { opacity: 0.4 } : {}), ...style }}>{children}</button>;
}
