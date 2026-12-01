/* Gráfico de linhas (ganhos, gastos, lucro) com tooltip e indicador de variação. */
import { useEffect, useRef, useState } from "react";
import { niceTicks } from "../lib/calculos";
import { SERIES } from "../lib/constantes";
import { formatCompact, formatCurrency } from "../lib/formato";
import { st } from "../styles/estilos";

export function LineChart({ data, visible, animKey }) {
  const wrapRef = useRef(null);
  const [w, setW] = useState(340);
  const [hover, setHover] = useState(null);
  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setHover(null), [animKey]);

  const series = SERIES.filter(s => visible[s.key]);
  const H = 230, padL = 40, padR = 14, padT = 16, padB = 28;
  const iw = Math.max(10, w - padL - padR), ih = H - padT - padB;
  const n = data.length;
  const vals = data.flatMap(d => series.map(s => d[s.key]));
  const ticks = niceTicks(Math.min(0, ...vals), Math.max(1, ...vals));
  const yMin = ticks[0], yMax = ticks[ticks.length - 1];
  const x = (i) => (n === 1 ? padL + iw / 2 : padL + (i * iw) / (n - 1));
  const y = (v) => padT + ih - ((v - yMin) / (yMax - yMin || 1)) * ih;
  const linePath = (key) => data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(" ");
  const base = y(Math.max(0, yMin));
  const areaPath = (key) => `${linePath(key)} L${x(n - 1).toFixed(1)},${base} L${x(0).toFixed(1)},${base} Z`;
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(iw / 46))));

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = n === 1 ? 0 : Math.round(((e.clientX - r.left - padL) / iw) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };
  const hv = hover !== null ? data[hover] : null;
  const tipW = 176;
  const tipLeft = hv ? Math.max(0, Math.min(w - tipW, x(hover) - tipW / 2)) : 0;

  return (
    <div ref={wrapRef} style={{ position: "relative", width: "100%", touchAction: "pan-y" }}>
      <svg width={w} height={H} style={{ display: "block", overflow: "visible" }} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="gradFat" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#0EA572" stopOpacity="0.28" /><stop offset="100%" stopColor="#0EA572" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map(t => (
          <g key={t}>
            <line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} style={{ stroke: t === 0 ? "var(--border-strong)" : "var(--border)" }} strokeDasharray={t === 0 ? "" : "3 4"} />
            <text x={padL - 8} y={y(t)} dy="0.32em" textAnchor="end" style={st.axisText}>{formatCompact(t)}</text>
          </g>
        ))}
        {data.map((d, i) => ((i % labelEvery === 0 && n - 1 - i >= labelEvery) || i === n - 1) ? (
          <text key={d.key} x={x(i)} y={H - 8} textAnchor="middle" style={{ ...st.axisText, fill: hover === i ? "var(--text)" : "var(--muted)" }}>{d.short}</text>
        ) : null)}
        {visible.fat && n > 1 && <path key={`a-${animKey}`} d={areaPath("fat")} fill="url(#gradFat)" className="area-in" />}
        {n > 1 && series.map(s => (
          <g key={`${s.key}-${animKey}`} className="draw-wrap">
            <path d={linePath(s.key)} fill="none" stroke={s.color} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dash || undefined} />
          </g>
        ))}
        {hv && <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + ih} style={{ stroke: "var(--muted)" }} />}
        {series.map(s => data.map((d, i) => {
          const show = hover === i || (hover === null && i === n - 1);
          return <circle key={`${s.key}-${i}`} cx={x(i)} cy={y(d[s.key])} r={show ? 4.5 : 0} fill={s.color} style={{ stroke: "var(--surface)" }} strokeWidth="2" className="dot" />;
        }))}
        <rect x={padL - 10} y={0} width={iw + 20} height={H} fill="transparent" />
      </svg>
      {hv && (
        <div className="tooltip" style={{ ...st.tooltip, width: tipW, left: tipLeft }}>
          <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 6, fontWeight: 600 }}>{hv.long}</div>
          {series.map(s => (
            <div key={s.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 3 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-2)" }}><span style={{ width: 8, height: 8, borderRadius: 2, background: s.color }} />{s.label}</span>
              <span className="num" style={{ fontSize: 12, fontWeight: 700, color: "#fff" }}>{formatCurrency(hv[s.key])}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Delta({ cur, prev, invert }) {
  if (prev === undefined) return <span style={st.statSub}>sem anterior</span>;
  if (prev === 0) return <span style={st.statSub}>—</span>;
  const pct = ((cur - prev) / Math.abs(prev)) * 100;
  const up = pct >= 0, good = invert ? !up : up;
  return <span className="num" style={{ fontSize: 11, fontWeight: 700, color: good ? "var(--emerald-text)" : "#EF4444" }}>{up ? "▲" : "▼"} {Math.abs(pct).toFixed(0)}%</span>;
}
