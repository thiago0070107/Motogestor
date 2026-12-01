/* Tela de abertura com a moto girando. */
import { MotoSVG } from "./MotoSVG";

export function Splash({ leaving, onSkip }) {
  return (
    <div className={`splash ${leaving ? "leaving" : ""}`} onClick={onSkip}>
      <div className="speed-lines">{Array.from({ length: 7 }).map((_, i) => <i key={i} style={{ top: `${18 + i * 10}%`, animationDelay: `${i * 0.17}s` }} />)}</div>
      <div className="splash-stage">
        <div className="moto-turntable"><MotoSVG /></div>
        <div className="moto-shadow" />
      </div>
      <div className="splash-title display">Moto<span className="brand-text">Gestor</span></div>
      <div className="splash-sub">Ligando o motor…</div>
      <div className="splash-bar"><i /></div>
    </div>
  );
}
