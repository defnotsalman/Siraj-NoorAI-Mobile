/* eslint-disable react-refresh/only-export-components -- shared motion
   primitives: components plus variants + celebrateStars by design. */
import { Children, useEffect, useRef } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";

/**
 * Shared SIRAAJ motion primitives.
 *
 *   <Stagger>…cards…</Stagger>          staggered entrance for children
 *   <CountUp value={120} suffix=" ★" /> animated number (counts in view)
 *   <ProgressRing value={7} max={10} /> circular progress with % centre
 *   <SkeletonCard />                    shimmering loading placeholder
 *   celebrateStars()                    emerald/gold star confetti burst
 *   <BottomSheet open onClose>…</BottomSheet>  spring sheet from the bottom
 *
 * Everything animates transform/opacity only and respects
 * prefers-reduced-motion.
 */

const SPRING = { type: "spring", stiffness: 320, damping: 26, mass: 0.9 };

/* ── Stagger ─────────────────────────────────────────────────────────────── */

export const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: SPRING },
};

const staggerItemReduced = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.15 } },
};

/**
 * Wraps each child in a motion item and staggers them in on mount.
 * `as` picks the container tag ('div' default, e.g. 'ul' / 'section').
 * Pass itemClassName when the wrapped items need layout classes
 * (e.g. 'h-full' inside a grid).
 */
export function Stagger({ children, className = "", itemClassName = "", as = "div" }) {
  const reduceMotion = useReducedMotion();
  const Container = motion[as] || motion.div;
  const item = reduceMotion ? staggerItemReduced : staggerItem;

  return (
    <Container
      className={className}
      variants={staggerContainer}
      initial="hidden"
      animate="show"
    >
      {Children.map(children, (child, i) =>
        child == null || child === false ? null : (
          <motion.div key={child.key ?? i} className={itemClassName} variants={item}>
            {child}
          </motion.div>
        ),
      )}
    </Container>
  );
}

/* ── CountUp ─────────────────────────────────────────────────────────────── */

/**
 * Counts from 0 (then from the previous value) to `value` when scrolled
 * into view. Extra props: prefix, decimals, duration (seconds), className.
 */
export function CountUp({
  value = 0,
  suffix = "",
  prefix = "",
  decimals = 0,
  duration = 0.9,
  className = "",
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const count = useMotionValue(0);
  const text = useTransform(count, (v) => {
    const n = Number(v.toFixed(decimals));
    return `${prefix}${n.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}${suffix}`;
  });

  useEffect(() => {
    if (!inView) return undefined;
    if (reduceMotion) {
      count.set(value);
      return undefined;
    }
    const controls = animate(count, value, { duration, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [inView, value, duration, reduceMotion, count]);

  return (
    <motion.span ref={ref} className={className}>
      {text}
    </motion.span>
  );
}

/* ── ProgressRing ────────────────────────────────────────────────────────── */

/**
 * Circular progress. Centre shows the animated % unless `label` is given
 * (then the label is shown and also used as the accessible name).
 */
export function ProgressRing({
  value = 0,
  max = 100,
  size = 96,
  label,
  strokeWidth = 9,
  className = "",
}) {
  const reduceMotion = useReducedMotion();
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || `${Math.round(pct)} percent complete`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-emerald-900/10 dark:stroke-white/10"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#147552"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - pct / 100) }}
          transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 20 }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-center font-display font-bold text-emerald-900 dark:text-amber-100">
        {label ? (
          <span style={{ fontSize: Math.max(11, size * 0.16) }}>{label}</span>
        ) : (
          <CountUp value={Math.round(pct)} suffix="%" className="text-lg" />
        )}
      </span>
    </div>
  );
}

/* ── SkeletonCard ────────────────────────────────────────────────────────── */

/** Shimmering placeholder card. `lines` = number of text lines. */
export function SkeletonCard({ lines = 3, className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-3xl border border-emerald-900/10 bg-white/70 p-5 shadow-soft dark:border-white/10 dark:bg-white/5 ${className}`}
    >
      <div className="flex items-center gap-3">
        <div className="skeleton h-12 w-12 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="skeleton h-4 w-2/3 rounded-full" />
          <div className="skeleton h-3 w-1/3 rounded-full" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {Array.from({ length: Math.max(1, lines) }).map((_, i) => (
          <div
            key={i}
            className="skeleton h-3 rounded-full"
            style={{ width: `${92 - i * 14}%` }}
          />
        ))}
      </div>
    </div>
  );
}

/* ── celebrateStars ──────────────────────────────────────────────────────── */

const STAR_COLORS = ["#147552", "#239668", "#f59e0b", "#fcd34d", "#fff3c4"];
const MAX_PARTICLES = 120;

/**
 * Emerald/gold star confetti burst. No-ops under prefers-reduced-motion.
 * opts are passed to canvas-confetti; particleCount is capped so a
 * celebration never janks a low-end phone. Returns a Promise.
 */
export async function celebrateStars(opts = {}) {
  if (typeof window === "undefined") return undefined;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;

  const { default: confetti } = await import("canvas-confetti");
  const particleCount = Math.min(opts.particleCount ?? 70, MAX_PARTICLES);

  return confetti({
    spread: 75,
    startVelocity: 32,
    scalar: 0.95,
    ticks: 170,
    gravity: 0.9,
    origin: { x: 0.5, y: 0.65 },
    disableForReducedMotion: true,
    zIndex: 9999,
    ...opts,
    // Caps/defaults that opts must not widen:
    particleCount,
    colors: opts.colors ?? STAR_COLORS,
    shapes: opts.shapes ?? ["star", "circle"],
  });
}

/* ── BottomSheet ─────────────────────────────────────────────────────────── */

/**
 * Spring bottom sheet with backdrop. Controlled: `open` (or `isOpen`),
 * `onClose`, optional `title`. Drag down / tap backdrop / Escape /
 * Android back button (via the app:back-close-modal event) to dismiss.
 */
export function BottomSheet({ open, isOpen, onClose, title, children, className = "" }) {
  const reduceMotion = useReducedMotion();
  const visible = open ?? isOpen ?? false;

  useEffect(() => {
    if (!visible) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    const onBack = () => onClose?.();
    window.addEventListener("keydown", onKey);
    window.addEventListener("app:back-close-modal", onBack);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("app:back-close-modal", onBack);
    };
  }, [visible, onClose]);

  return (
    <AnimatePresence>
      {visible && (
        <div className="fixed inset-0 z-[80]" data-modal-open="true">
          <motion.button
            type="button"
            aria-label="Close"
            className="bottom-sheet-backdrop absolute inset-0 h-full w-full cursor-default"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.22 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title || undefined}
            className={`bottom-sheet ${className}`}
            initial={reduceMotion ? { opacity: 0 } : { y: "105%" }}
            animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { y: "105%" }}
            transition={
              reduceMotion
                ? { duration: 0.15 }
                : { type: "spring", stiffness: 340, damping: 34, mass: 0.9 }
            }
            drag={reduceMotion ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.55 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 550) onClose?.();
            }}
          >
            <div aria-hidden="true" className="bottom-sheet-handle" />
            {title && (
              <h2 className="mb-3 text-center font-display text-lg font-bold text-emerald-950 dark:text-amber-50">
                {title}
              </h2>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default Stagger;
