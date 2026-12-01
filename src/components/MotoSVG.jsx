/* Ilustração da moto usada na abertura e no login. */
export function MotoSVG({ width = 230 }) {
  const Wheel = ({ cx }) => (
    <g>
      <circle cx={cx} cy="100" r="29" fill="none" stroke="#0B0B0D" strokeWidth="10" />
      <circle cx={cx} cy="100" r="29" fill="none" stroke="#3F3F46" strokeWidth="2" />
      <g className="wheel-spin" style={{ transformOrigin: `${cx}px 100px` }}>
        <circle cx={cx} cy="100" r="19" fill="none" stroke="#A1A1AA" strokeWidth="2.5" />
        {[0, 45, 90, 135].map(a => (
          <line key={a} x1={cx - 19 * Math.cos(a * Math.PI / 180)} y1={100 - 19 * Math.sin(a * Math.PI / 180)}
            x2={cx + 19 * Math.cos(a * Math.PI / 180)} y2={100 + 19 * Math.sin(a * Math.PI / 180)} stroke="#71717A" strokeWidth="2" />
        ))}
        <circle cx={cx} cy="100" r="5" fill="#FB7185" />
      </g>
    </g>
  );
  return (
    <svg viewBox="0 0 240 140" width={width} height={width * 0.58} aria-hidden="true">
      <defs>
        <linearGradient id="tank" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#FB7185" /><stop offset="1" stopColor="#9F1239" /></linearGradient>
        <radialGradient id="beam" cx="0" cy="0.5" r="1"><stop offset="0" stopColor="#FFF1F2" stopOpacity=".6" /><stop offset="1" stopColor="#FFF1F2" stopOpacity="0" /></radialGradient>
      </defs>
      <path className="beam" d="M182 62 L240 40 L240 86 Z" fill="url(#beam)" />
      <path d="M100 99 Q 72 110 40 97" stroke="#A1A1AA" strokeWidth="6" strokeLinecap="round" fill="none" />
      <line x1="60" y1="100" x2="112" y2="92" stroke="#3F3F46" strokeWidth="7" strokeLinecap="round" />
      <Wheel cx={60} /><Wheel cx={184} />
      <rect x="96" y="76" width="40" height="25" rx="7" fill="#1F1F26" stroke="#3F3F46" />
      <path d="M104 82 h24 M104 88 h24 M104 94 h24" stroke="#3F3F46" strokeWidth="2" />
      <path d="M38 61 L66 63 L63 72 L42 70 Z" fill="url(#tank)" />
      <path d="M60 66 Q78 56 114 59 L110 70 Q82 70 62 74 Z" fill="#0B0B0D" stroke="#27272A" />
      <path d="M90 74 L113 55 Q142 46 161 57 L151 77 Z" fill="url(#tank)" />
      <path d="M118 58 Q138 52 152 58" stroke="#fff" strokeOpacity=".5" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <line x1="160" y1="58" x2="184" y2="100" stroke="#D4D4D8" strokeWidth="6" strokeLinecap="round" />
      <path d="M163 82 Q184 64 206 84" stroke="#27272A" strokeWidth="5" fill="none" strokeLinecap="round" />
      <line x1="159" y1="57" x2="161" y2="43" stroke="#A1A1AA" strokeWidth="4" strokeLinecap="round" />
      <line x1="152" y1="42" x2="170" y2="46" stroke="#E4E4E7" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="176" cy="62" r="7" fill="#FFF7ED" className="headlight" />
      <circle cx="44" cy="66" r="3" fill="#E11D48" />
    </svg>
  );
}
