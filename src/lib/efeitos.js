/* Efeitos visuais: números que contam até o valor e confete ao bater a meta. */
import { useEffect, useRef, useState } from "react";
import { prefersReduced } from "./formato";

export /* ─── Número que "conta" até o valor ─── */
function useCountUp(value, duration = 700) {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);
  useEffect(() => {
    if (prefersReduced()) { setDisplay(value); fromRef.current = value; return; }
    const from = fromRef.current;
    if (from === value) return;
    let raf, start;
    const step = (t) => {
      if (!start) start = t;
      const p = Math.min(1, (t - start) / duration);
      const cur = from + (value - from) * (1 - Math.pow(1 - p, 4));
      fromRef.current = cur; setDisplay(cur);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return display;
}

export /* ─── Confete quando bate a meta ─── */
function confetti() {
  if (prefersReduced()) return;
  const colors = ["#E11D48", "var(--emerald-text)", "#E11D48", "#FB7185", "var(--brand-text)", "#fff"];
  const wrap = document.createElement("div");
  wrap.className = "confetti-wrap";
  for (let i = 0; i < 60; i++) {
    const p = document.createElement("i");
    p.style.left = Math.random() * 100 + "%";
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 0.4 + "s";
    p.style.animationDuration = 1.6 + Math.random() * 1.2 + "s";
    p.style.setProperty("--x", (Math.random() * 200 - 100) + "px");
    p.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
    wrap.appendChild(p);
  }
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 3500);
}
