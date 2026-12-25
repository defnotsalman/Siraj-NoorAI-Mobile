import { motion, useReducedMotion } from "framer-motion";

/**
 * Noor — faceless lantern (hybrid identity, 2026-12-24).
 * No eyes, no mouth, no cheeks: expression is flame size/lean, arm pose
 * and body tilt only, so Noor stays tasweer-safe for every family.
 * Flat colour only — no gradients, no glow. Transform/opacity motion.
 * `quiet` = still, small flame: used beside Quran text so Noor never
 * competes with the ayah.
 * state: idle|wave|happy|thinking|listening|sleeping|celebrate|point|retry
 */
const LABELS = {
  idle: "Noor the lantern", wave: "Noor the lantern waving hello",
  happy: "Noor the lantern, happy", thinking: "Noor the lantern is thinking",
  listening: "Noor the lantern is listening", sleeping: "Noor the lantern is sleeping",
  celebrate: "Noor the lantern celebrating", point: "Noor the lantern pointing the way",
  retry: "Noor the lantern saying: try once more",
};
const INK = "#10332F", AMBER = "#F5A623", AMBER_LT = "#FFC531",
  CREAM = "#FFF6E0", MADDER = "#B5442C", HILL = "#22604B";

export default function NoorMascot({ state = "idle", size = 96, className = "", label, quiet = false }) {
  const reduce = useReducedMotion();
  const s = LABELS[state] ? state : "idle";
  const still = reduce || quiet;
  const joyful = s === "happy" || s === "celebrate";
  const flameScale = quiet ? 0.72 : s === "sleeping" ? 0.55 : s === "retry" ? 0.78
    : s === "listening" ? 1.18 : joyful ? 1.22 : 1;
  const flameLean = s === "listening" ? 7 : s === "thinking" ? -6 : s === "point" ? 5 : 0;
  const body = still
    ? { y: 0, rotate: s === "thinking" ? -4 : s === "retry" ? 3 : 0 }
    : joyful ? { y: [0, -12, 0, -6, 0], rotate: [0, -3, 3, 0] }
    : s === "listening" ? { y: [0, -2, 0], rotate: [0, 2, 0] }
    : s === "sleeping" ? { y: [0, 2, 0], rotate: [0, 1.5, 0] }
    : { y: [0, -3, 0], rotate: [0, 1, 0, -1, 0] };
  const arm = (side) => {
    const r = side === "right";
    const up = joyful || (r && (s === "wave" || s === "point"));
    const cupped = s === "listening";
    const d = cupped
      ? (r ? "M82 74 Q92 84 84 94" : "M38 74 Q28 84 36 94")
      : up ? (r ? "M82 70 Q98 62 101 44" : "M38 70 Q22 62 19 44")
      : (r ? "M82 72 Q95 78 94 90" : "M38 72 Q25 78 26 90");
    const hand = cupped ? { cx: r ? 84 : 36, cy: 95 }
      : up ? { cx: r ? 101 : 19, cy: 42 } : { cx: r ? 94 : 26, cy: 92 };
    return (
      <g key={side}>
        <path d={d} fill="none" stroke="#8A5A33" strokeWidth="7" strokeLinecap="round" />
        <circle cx={hand.cx} cy={hand.cy} r="5.5" fill={AMBER_LT} stroke={INK} strokeWidth="2.5" />
      </g>
    );
  };
  const accessible = label === undefined ? LABELS[s] : label;
  return (
    <div className={`relative inline-flex shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
      role={accessible ? "img" : undefined}
      aria-label={accessible || undefined}
      aria-hidden={accessible ? undefined : true}>
      {s === "listening" && !quiet && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-[4%] rounded-full border-[3px] border-[#F5A623]/70" />
      )}
      {s === "sleeping" && (
        <span aria-hidden="true" className="absolute -top-1 right-1 font-display font-bold text-[#C8A86B]"
          style={{ fontSize: Math.max(11, size * 0.16) }}>Z z</span>
      )}
      <motion.svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" focusable="false"
        animate={body}
        transition={still ? { duration: 0 }
          : { duration: joyful ? 0.9 : s === "sleeping" ? 3.6 : 2.6, repeat: Infinity, ease: "easeInOut" }}
        style={{ transformOrigin: "50% 88%" }}>
        {arm("left")}{arm("right")}
        <circle cx="60" cy="12" r="7" fill="none" stroke={INK} strokeWidth="4.5" />
        <rect x="57" y="17" width="6" height="9" rx="3" fill={AMBER} />
        <path d="M38 42 Q60 16 82 42 L88 50 H32 Z" fill={HILL} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <rect x="27" y="48" width="66" height="8" rx="4" fill={AMBER} stroke={INK} strokeWidth="2.5" />
        <path d="M36 56 H84 L82 63 H38 Z" fill={MADDER} />
        <path d="M76 63 L82 63 L80 76 L74 72 Z" fill={MADDER} />
        <path d="M35 56 H85 L81 92 Q60 101 39 92 Z" fill={CREAM} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <path d="M45 64 Q43 78 46 93" fill="none" stroke={HILL} strokeWidth="2.5" opacity="0.35" />
        <path d="M75 64 Q77 78 74 93" fill="none" stroke={HILL} strokeWidth="2.5" opacity="0.35" />
        <motion.g
          animate={still ? { scale: flameScale, rotate: flameLean }
            : { scale: [flameScale, flameScale * 1.06, flameScale], rotate: [flameLean, flameLean + 2, flameLean] }}
          transition={still ? { duration: 0 } : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          style={{ transformBox: "fill-box", transformOrigin: "50% 92%" }}>
          <path d="M60 62 Q71 76 66 88 Q60 95 54 88 Q49 76 60 62 Z" fill={AMBER} />
          <path d="M60 74 Q66 82 63 89 Q60 92 57 89 Q54 82 60 74 Z" fill="#FFF3C4" />
        </motion.g>
        <rect x="37" y="95" width="46" height="9" rx="4.5" fill={HILL} stroke={INK} strokeWidth="2.5" />
        <ellipse cx="48" cy="108" rx="8" ry="4" fill={MADDER} />
        <ellipse cx="72" cy="108" rx="8" ry="4" fill={MADDER} />
      </motion.svg>
    </div>
  );
}
