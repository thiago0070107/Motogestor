/* Utilidades de formatação (moeda, datas, números) e pequenas funções auxiliares. */
import { WEEKDAYS } from "./constantes";

export const formatCurrency = (v) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

export function formatCompact(v) {
  if (Math.abs(v) >= 1000) return `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}k`;
  return Math.round(v).toLocaleString("pt-BR");
}

export const fmtNum = (v, d = 1) => (v || 0).toLocaleString("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: 0 });

export const pad = (n) => String(n).padStart(2, "0");

export const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayIso = () => isoOf(new Date());

export const parseIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };

export const addDays = (iso, n) => { const d = parseIso(iso); d.setDate(d.getDate() + n); return isoOf(d); };

export const daysInMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

export const ddmm = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;

export const fmtDay = (iso) => { const d = parseIso(iso); return `${WEEKDAYS[d.getDay()]}, ${ddmm(d)}`; };

export const fmtFull = (iso) => { const d = parseIso(iso); return `${ddmm(d)}/${d.getFullYear()}`; };

export const startOfWeekIso = (iso) => { const d = parseIso(iso); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return isoOf(d); };

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));

export function num(v) {
  const s = String(v ?? "").trim();
  if (!s) return 0;
  const n = s.includes(",") ? parseFloat(s.replace(/\./g, "").replace(",", ".")) : parseFloat(s);
  return isNaN(n) ? 0 : n;
}

export const prefersReduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export const buzz = (ms = 8) => { try { navigator.vibrate?.(ms); } catch {} };

export const daysBetween = (a, b) => Math.round((parseIso(b) - parseIso(a)) / 86400000);

export function greetNow() { const h = new Date().getHours(); return h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"; }
