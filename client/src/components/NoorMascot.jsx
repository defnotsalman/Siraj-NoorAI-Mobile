import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * Noor — the SIRAAJ lantern mascot.
 *
 * Props:
 *   state     'idle' | 'wave' | 'happy' | 'thinking' | 'listening'
 *             | 'sleeping' | 'celebrate'   (default 'idle')
 *   size      rendered width/height in px (default 96, readable at 32)
 *   className extra classes for the wrapper
 *   label     accessible name; pass '' / null to hide from assistive tech
 *             (e.g. when adjacent text already says the same thing)
 */

const STATES = ["idle", "wave", "happy", "thinking", "listening", "sleeping", "celebrate"];

const DEFAULT_LABELS = {
  idle: "Noor the lantern",
  wave: "Noor the lantern waving hello",
  happy: "Noor the lantern, happy",
  thinking: "Noor the lantern is thinking",
  listening: "Noor the lantern is listening",
  sleeping: "Noor the lantern is sleeping",
  celebrate: "Noor the lantern celebrating",
};

const EMERALD_DARK = "#0b3d2e";
const EMERALD = "#147552";
const GOLD = "#f59e0b";
const GOLD_LIGHT = "#fcd34d";

function Star({ x, y, scale = 1, fill = GOLD, delay = 0, reduced }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <motion.path
      d="M0 -7 L2 -2.2 L7 -2 L3.2 1.2 L4.4 6.4 L0 3.4 L-4.4 6.4 L-3.2 1.2 L-7 -2 L-2 -2.2 Z"
      fill={fill}
      initial={{ opacity: 0 }}
      animate={
        reduced
          ? { opacity: 1 }
          : { opacity: [0, 1, 1, 0.35, 1], scale: [0.6, 1.15, 0.95, 1.1, 1] }
      }
      transition={
        reduced
          ? { duration: 0 }
          : { duration: 1.6, delay, repeat: Infinity, ease: "easeInOut" }
      }
      style={{ transformBox: "fill-box", transformOrigin: "center" }}
    />
    </g>
  );
}

export default function NoorMascot({ state = "idle", size = 96, className = "", label }) {
  const reduceMotion = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const s = STATES.includes(state) ? state : "idle";
  const sleeping = s === "sleeping";
  const joyful = s === "happy" || s === "celebrate";
  const accessibleLabel = label === undefined ? DEFAULT_LABELS[s] : label;

  /* Whole-body motion per state (transform/opacity only). */
  const bodyAnimate = reduceMotion
    ? { y: 0, rotate: s === "thinking" ? -4 : 0, scale: 1 }
    : {
        idle: { y: [0, -4, 0], rotate: [0, 1.2, 0, -1.2, 0] },
        wave: { y: [0, -3, 0], rotate: [0, 2, 0, -2, 0] },
        happy: { y: [0, -13, 0, -7, 0], scaleY: [1, 1.04, 0.94, 1.02, 1] },
        celebrate: { y: [0, -15, 0, -9, 0], rotate: [0, -3, 3, -2, 0], scaleY: [1, 1.05, 0.93, 1.02, 1] },
        thinking: { y: [0, -2, 0], rotate: [-4, 3, -4] },
        listening: { scale: [1, 1.045, 1], y: [0, -2, 0] },
        sleeping: { y: [0, 2, 0], rotate: [0, 1.5, 0] },
      }[s];

  const bodyTransition = reduceMotion
    ? { duration: 0 }
    : {
        duration: joyful ? 0.9 : s === "sleeping" ? 3.6 : s === "listening" ? 1.4 : 2.6,
        repeat: Infinity,
        ease: "easeInOut",
      };

  /* Arms: raised for wave (right) / celebrate (both), relaxed otherwise. */
  const armStroke = { stroke: EMERALD, strokeWidth: 7, strokeLinecap: "round", fill: "none" };
  const leftArmUp = s === "celebrate";
  const rightArmUp = s === "wave" || s === "celebrate";

  const renderArm = (side, up) => {
    const isRight = side === "right";
    const shoulderX = isRight ? 82 : 38;
    const d = up
      ? isRight
        ? "M82 70 Q97 64 100 46"
        : "M38 70 Q23 64 20 46"
      : isRight
        ? "M82 72 Q95 78 94 90"
        : "M38 72 Q25 78 26 90";
    const hand = up
      ? { cx: isRight ? 100 : 20, cy: 44 }
      : { cx: isRight ? 94 : 26, cy: 92 };
    const waving = !reduceMotion && up;
    return (
      <motion.g
        animate={
          waving
            ? { rotate: isRight ? [0, 16, -8, 16, 0] : [0, -14, 8, -14, 0] }
            : { rotate: 0 }
        }
        transition={
          waving
            ? { duration: s === "wave" ? 1.1 : 0.8, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.2 }
        }
        style={{ transformOrigin: `${shoulderX}px 70px` }}
      >
        <path d={d} {...armStroke} />
        <circle cx={hand.cx} cy={hand.cy} r="5.5" fill={GOLD_LIGHT} stroke={EMERALD_DARK} strokeWidth="2.5" />
      </motion.g>
    );
  };

  const eyesClosed = sleeping || joyful;
  const blink = !reduceMotion && !eyesClosed;

  return (
    <div
      className={`relative inline-flex shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
      role={accessibleLabel ? "img" : undefined}
      aria-label={accessibleLabel || undefined}
      aria-hidden={accessibleLabel ? undefined : true}
    >
      {/* Listening pulse rings */}
      {s === "listening" &&
        [0, 1].map((i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className="pointer-events-none absolute inset-[6%] rounded-full border-[3px] border-emerald-500/60"
            initial={{ opacity: 0, scale: 0.72 }}
            animate={
              reduceMotion
                ? { opacity: 0.45, scale: 0.92 }
                : { opacity: [0.65, 0], scale: [0.72, 1.12] }
            }
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 1.6, delay: i * 0.8, repeat: Infinity, ease: "easeOut" }
            }
          />
        ))}

      {/* Thinking dots */}
      {s === "thinking" && (
        <span aria-hidden="true" className="absolute -top-1 right-0 flex gap-[3px]">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="block rounded-full bg-amber-500"
              style={{ width: Math.max(4, size * 0.07), height: Math.max(4, size * 0.07) }}
              animate={reduceMotion ? { opacity: 0.9 } : { opacity: [0.25, 1, 0.25], y: [0, -3, 0] }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 1.1, delay: i * 0.18, repeat: Infinity, ease: "easeInOut" }
              }
            />
          ))}
        </span>
      )}

      {/* Sleeping Zzz */}
      {sleeping && (
        <span aria-hidden="true" className="absolute -top-1 right-0 font-black text-emerald-700 dark:text-emerald-300">
          {["z", "Z", "Z"].map((z, i) => (
            <motion.span
              key={i}
              className="absolute font-display"
              style={{
                right: i * size * 0.11,
                top: -i * size * 0.1,
                fontSize: Math.max(9, size * (0.13 + i * 0.045)),
                lineHeight: 1,
              }}
              animate={reduceMotion ? { opacity: 0.85 } : { opacity: [0, 1, 0], y: [2, -4, -8] }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 2.7, delay: i * 0.85, repeat: Infinity, ease: "easeInOut" }
              }
            >
              {z}
            </motion.span>
          ))}
        </span>
      )}

      <motion.svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        aria-hidden="true"
        focusable="false"
        animate={bodyAnimate}
        transition={bodyTransition}
        style={{
          transformOrigin: "50% 88%",
          opacity: sleeping ? 0.82 : 1,
          filter: sleeping ? "saturate(0.55)" : undefined,
        }}
      >
        <defs>
          <linearGradient id={`noor-cap-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#239668" />
            <stop offset="100%" stopColor="#0e4a37" />
          </linearGradient>
          <linearGradient id={`noor-glass-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff3c4" />
            <stop offset="55%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#fbbf24" />
          </linearGradient>
          <radialGradient id={`noor-glow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fcd34d" stopOpacity="0.85" />
            <stop offset="70%" stopColor="#f59e0b" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Warm glow behind the glass */}
        <motion.circle
          cx="60"
          cy="68"
          r="46"
          fill={`url(#noor-glow-${uid})`}
          animate={
            reduceMotion
              ? { opacity: sleeping ? 0.25 : 0.75 }
              : { opacity: sleeping ? [0.18, 0.3, 0.18] : s === "listening" ? [0.55, 1, 0.55] : [0.65, 0.95, 0.65] }
          }
          transition={reduceMotion ? { duration: 0 } : { duration: sleeping ? 3.6 : 2.2, repeat: Infinity, ease: "easeInOut" }}
        />

        {joyful && (
          <>
            <Star x={14} y={30} scale={0.9} delay={0} reduced={reduceMotion} />
            <Star x={106} y={26} scale={1.05} fill={EMERALD} delay={0.35} reduced={reduceMotion} />
            <Star x={102} y={86} scale={0.75} delay={0.7} reduced={reduceMotion} />
            <Star x={16} y={90} scale={0.7} fill="#45b483" delay={0.2} reduced={reduceMotion} />
            {s === "celebrate" && <Star x={60} y={6} scale={0.85} delay={0.5} reduced={reduceMotion} />}
          </>
        )}

        {renderArm("left", leftArmUp)}
        {renderArm("right", rightArmUp)}

        {/* Hanging ring + stem */}
        <circle cx="60" cy="13" r="7" fill="none" stroke={EMERALD_DARK} strokeWidth="4.5" />
        <rect x="57" y="18" width="6" height="9" rx="3" fill={GOLD} />

        {/* Emerald cap with a gold star */}
        <path d="M33 42 Q60 20 87 42 L91 50 H29 Z" fill={`url(#noor-cap-${uid})`} stroke={EMERALD_DARK} strokeWidth="3" strokeLinejoin="round" />
        <path
          d="M60 29 l2.1 4.4 4.8.6 -3.5 3.3 1 4.7 -4.4-2.4 -4.4 2.4 1-4.7 -3.5-3.3 4.8-.6 Z"
          fill={GOLD_LIGHT}
        />
        <rect x="27" y="48" width="66" height="8" rx="4" fill={GOLD} stroke={EMERALD_DARK} strokeWidth="2.5" />

        {/* Glass body */}
        <path
          d="M35 56 H85 L81 92 Q60 101 39 92 Z"
          fill={`url(#noor-glass-${uid})`}
          stroke={EMERALD_DARK}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Lantern ribs */}
        <path d="M45 57 Q43 76 46 94" fill="none" stroke={EMERALD} strokeWidth="2.5" opacity="0.35" />
        <path d="M75 57 Q77 76 74 94" fill="none" stroke={EMERALD} strokeWidth="2.5" opacity="0.35" />

        {/* Cheeks */}
        <circle cx="44" cy="79" r="4.6" fill="#fb923c" opacity={sleeping ? 0.25 : 0.55} />
        <circle cx="76" cy="79" r="4.6" fill="#fb923c" opacity={sleeping ? 0.25 : 0.55} />

        {/* Eyes */}
        {eyesClosed ? (
          <g fill="none" stroke={EMERALD_DARK} strokeWidth="4" strokeLinecap="round">
            {joyful ? (
              <>
                <path d="M43 72 Q49 65 55 72" />
                <path d="M65 72 Q71 65 77 72" />
              </>
            ) : (
              <>
                <path d="M43 70 Q49 75 55 70" />
                <path d="M65 70 Q71 75 77 70" />
              </>
            )}
          </g>
        ) : (
          <motion.g
            animate={blink ? { scaleY: [1, 1, 0.08, 1, 1] } : { scaleY: 1 }}
            transition={
              blink
                ? { duration: 3.4, times: [0, 0.86, 0.9, 0.94, 1], repeat: Infinity, ease: "easeInOut" }
                : { duration: 0 }
            }
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
          >
            <ellipse cx="49" cy="70" rx="4.4" ry="5.6" fill={EMERALD_DARK} />
            <ellipse cx="71" cy="70" rx="4.4" ry="5.6" fill={EMERALD_DARK} />
            <circle cx="50.6" cy="67.8" r="1.6" fill="#ffffff" />
            <circle cx="72.6" cy="67.8" r="1.6" fill="#ffffff" />
          </motion.g>
        )}

        {/* Mouth */}
        {joyful ? (
          <path d="M51 79 Q60 90 69 79 Q60 84 51 79 Z" fill={EMERALD_DARK} />
        ) : sleeping ? (
          <circle cx="60" cy="82" r="3" fill="none" stroke={EMERALD_DARK} strokeWidth="3" />
        ) : s === "thinking" ? (
          <path d="M55 83 Q60 80.5 65 83" fill="none" stroke={EMERALD_DARK} strokeWidth="3.5" strokeLinecap="round" />
        ) : (
          <path d="M52 79 Q60 87 68 79" fill="none" stroke={EMERALD_DARK} strokeWidth="3.8" strokeLinecap="round" />
        )}

        {/* Base + feet */}
        <rect x="37" y="95" width="46" height="9" rx="4.5" fill={`url(#noor-cap-${uid})`} stroke={EMERALD_DARK} strokeWidth="2.5" />
        <ellipse cx="48" cy="108" rx="8" ry="4" fill={EMERALD_DARK} />
        <ellipse cx="72" cy="108" rx="8" ry="4" fill={EMERALD_DARK} />
      </motion.svg>
    </div>
  );
}
