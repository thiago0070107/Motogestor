/* Painel que sobe de baixo (bottom sheet). */
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { st } from "../styles/estilos";

export function Sheet({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ ...st.cardTitle, fontSize: 17 }} className="display">{title}</div>
          <button onClick={onClose} className="btn-ghost" style={st.iconBtnLg}>✕</button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
