// ─────────────────────────────────────────────────────────────────────────────
// MouthDiagram — side-profile mouth/tongue illustration for Noorani Qaida.
// One reusable SVG, parameterized by makhraj group (data/qaida.js): the
// tongue shape changes per articulation point and a gold marker pulses at
// the exact spot where the sound is made. Labels in Roman Urdu so a child
// (and parent) can follow: Hont, Daant, Taalu, Zuban, Gala.
// Face looks left: lips at left, throat at right/bottom.
// ─────────────────────────────────────────────────────────────────────────────

// Tongue outline paths per position family. Mouth cavity spans roughly
// x 78–238, palate roof y≈86, mouth floor y≈168.
const TONGUE_PATHS = {
  // Resting low (throat letters, lips, jawf)
  low: 'M92 166 C120 148 168 144 204 152 C224 157 236 166 238 176 L238 190 L96 190 C90 182 88 174 92 166 Z',
  // Tip raised to upper teeth base / gums
  tipUp: 'M88 118 C96 112 106 116 112 128 C132 142 176 146 206 152 C224 156 236 166 238 176 L238 190 L96 190 C86 168 80 132 88 118 Z',
  // Tip at teeth edge, slightly out
  tipEdge: 'M76 126 C86 118 98 122 106 134 C128 146 174 148 206 152 C224 156 236 166 238 176 L238 190 L96 190 C84 170 68 140 76 126 Z',
  // Tip near teeth, small gap (safir)
  tipNear: 'M94 130 C104 124 114 130 120 140 C140 150 178 150 206 154 C224 158 236 166 238 176 L238 190 L96 190 C88 170 86 142 94 130 Z',
  // Middle raised to palate
  middleUp: 'M94 164 C118 150 136 118 162 104 C182 94 204 104 218 128 C230 148 236 164 238 176 L238 190 L96 190 C90 182 90 172 94 164 Z',
  // Back raised (kaaf)
  backUp: 'M94 166 C124 152 158 146 186 122 C202 108 220 112 230 132 C236 146 238 162 238 176 L238 190 L96 190 C90 182 90 174 94 166 Z',
  // Deepest back raised to soft palate (qaaf)
  backDeep: 'M94 166 C126 154 164 150 196 116 C210 100 228 104 234 126 C238 142 238 162 238 176 L238 190 L96 190 C90 182 90 174 94 166 Z',
  // Side edge pressed up (daad) — drawn raised at back-side with note marker
  sideUp: 'M94 166 C120 150 150 138 182 124 C206 114 226 124 234 146 C238 158 238 168 238 176 L238 190 L96 190 C90 182 90 174 94 166 Z',
};

// Per makhraj group: tongue shape + gold marker position + lip style.
const VARIANTS = {
  jawf: { tongue: 'low', marker: [158, 118], lips: 'open' },
  throatDeep: { tongue: 'low', marker: [252, 196], lips: 'open' },
  throatMid: { tongue: 'low', marker: [248, 168], lips: 'open' },
  throatNear: { tongue: 'low', marker: [240, 138], lips: 'open' },
  tongueBackDeep: { tongue: 'backDeep', marker: [214, 104], lips: 'open' },
  tongueBack: { tongue: 'backUp', marker: [198, 112], lips: 'open' },
  tongueMiddle: { tongue: 'middleUp', marker: [164, 100], lips: 'open' },
  tongueSide: { tongue: 'sideUp', marker: [196, 120], lips: 'open' },
  tongueTipGum: { tongue: 'tipUp', marker: [98, 112], lips: 'open' },
  tongueTip: { tongue: 'tipUp', marker: [100, 114], lips: 'open' },
  tongueTipVibrate: { tongue: 'tipUp', marker: [98, 112], lips: 'open' },
  tongueTipTeethBase: { tongue: 'tipUp', marker: [94, 110], lips: 'open' },
  tongueTipIncisors: { tongue: 'tipNear', marker: [96, 124], lips: 'open' },
  tongueTipTeethEdge: { tongue: 'tipEdge', marker: [82, 120], lips: 'open' },
  lipsTeeth: { tongue: 'low', marker: [80, 128], lips: 'teeth' },
  lips: { tongue: 'low', marker: [66, 132], lips: 'closed' },
  lipsRound: { tongue: 'low', marker: [62, 132], lips: 'round' },
};

export default function MouthDiagram({ makhraj, letter }) {
  const v = VARIANTS[makhraj] || VARIANTS.jawf;
  const [mx, my] = v.marker;

  return (
    <svg
      viewBox="0 0 320 240"
      role="img"
      aria-label={letter ? `${letter} ke liye munh aur zuban ki position` : 'Munh aur zuban ki position'}
      className="w-full h-auto"
    >
      {/* Head profile outline (facing left) */}
      <path
        d="M96 18 C150 6 226 22 258 66 C282 100 286 150 272 196 L268 228 L196 228 C210 206 214 196 212 186 L96 190 C78 190 66 178 62 160 C58 146 60 138 54 130 C48 122 50 112 58 106 C64 92 66 76 72 58 C78 38 84 24 96 18 Z"
        className="fill-amber-50 dark:fill-emerald-950 stroke-palm-700/50 dark:stroke-palm-300/40"
        strokeWidth="2.5"
      />
      {/* Nasal cavity hint */}
      <path d="M96 62 C130 52 168 58 196 78" fill="none" className="stroke-palm-600/40 dark:stroke-palm-300/40" strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" />
      {/* Palate (taalu) */}
      <path
        d="M84 104 C120 84 176 80 216 98 C232 106 242 120 246 138"
        fill="none"
        className="stroke-gold-600 dark:stroke-gold-400"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Throat passage */}
      <path
        d="M246 138 C252 162 254 190 250 218"
        fill="none"
        className="stroke-palm-600/60 dark:stroke-palm-300/60"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* Upper teeth */}
      <rect x="76" y="102" width="15" height="24" rx="4" className="fill-white stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.5" />
      {/* Lower teeth */}
      <rect x="78" y="146" width="14" height="20" rx="4" className="fill-white stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.5" />
      {/* Tongue */}
      <path
        d={TONGUE_PATHS[v.tongue]}
        className="fill-rose-300 dark:fill-rose-400/80 stroke-rose-500/70 dark:stroke-rose-300/70"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Lips */}
      {v.lips === 'closed' && (
        <path d="M52 118 C62 112 72 116 74 126 C74 138 64 146 54 144 C46 136 45 126 52 118 Z" className="fill-rose-400 dark:fill-rose-500 stroke-rose-600/60" strokeWidth="2" />
      )}
      {v.lips === 'round' && (
        <ellipse cx="58" cy="131" rx="13" ry="16" className="fill-none stroke-rose-500 dark:stroke-rose-400" strokeWidth="6" />
      )}
      {v.lips === 'teeth' && (
        <path d="M54 140 C64 134 74 134 80 140 C74 150 62 152 54 148 Z" className="fill-rose-400 dark:fill-rose-500 stroke-rose-600/60" strokeWidth="2" />
      )}
      {v.lips === 'open' && (
        <>
          <path d="M52 112 C62 106 72 108 76 116 C68 122 58 122 52 118 Z" className="fill-rose-400 dark:fill-rose-500" />
          <path d="M54 146 C64 140 74 142 78 148 C70 156 60 155 54 151 Z" className="fill-rose-400 dark:fill-rose-500" />
        </>
      )}
      {/* Articulation marker */}
      <circle cx={mx} cy={my} r="16" className="fill-gold-400/30">
        <animate attributeName="r" values="12;19;12" dur="1.6s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.7;0.25;0.7" dur="1.6s" repeatCount="indefinite" />
      </circle>
      <circle cx={mx} cy={my} r="7" className="fill-gold-500 stroke-white dark:stroke-emerald-950" strokeWidth="2.5" />
      {/* Labels */}
      <g className="fill-slate-600 dark:fill-slate-300" fontSize="11" fontWeight="700">
        <text x="18" y="104">Hont</text>
        <text x="18" y="176">Daant</text>
        <text x="140" y="66">Taalu</text>
        <text x="138" y="212">Zuban</text>
        <text x="262" y="160">Gala</text>
      </g>
      <g className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.2">
        <line x1="46" y1="108" x2="56" y2="118" />
        <line x1="52" y1="170" x2="76" y2="158" />
        <line x1="152" y1="70" x2="156" y2="84" />
        <line x1="150" y1="204" x2="152" y2="188" />
        <line x1="260" y1="156" x2="252" y2="158" />
      </g>
    </svg>
  );
}
