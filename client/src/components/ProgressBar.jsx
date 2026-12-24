import { motion, useReducedMotion } from "framer-motion";
import { CountUp } from "./motion";

/**
 * Animated progress bar.
 *   <ProgressBar />                                  → 35% "Reading Progress"
 *   <ProgressBar value={7} max={10} label="Hifz" />  → 70%
 *
 * Legacy props from StoryDetails still work: hasRead (fills the bar),
 * onMarkAsRead + updating (render a "Mark as read" button underneath).
 */
function ProgressBar({
  value,
  max = 100,
  label = "Reading Progress",
  className = "",
  hasRead,
  onMarkAsRead,
  updating,
}) {
  const reduceMotion = useReducedMotion();
  const resolvedValue = value ?? (hasRead === undefined ? 35 : hasRead ? max : 35);
  const pct = Math.max(0, Math.min(100, max > 0 ? (resolvedValue / max) * 100 : 0));

  return (
    <div className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        {label && (
          <p className="font-display text-sm font-bold text-emerald-950 dark:text-amber-50">
            {label}
          </p>
        )}
        <CountUp
          value={Math.round(pct)}
          suffix="%"
          className="ml-auto font-display text-sm font-black tabular-nums text-emerald-700 dark:text-gold-300"
        />
      </div>

      <div
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || "Progress"}
        className="h-4 w-full overflow-hidden rounded-full bg-emerald-950/10 shadow-inner dark:bg-white/10"
      >
        <motion.div
          className="relative h-full rounded-full bg-gradient-to-r from-palm-600 via-palm-500 to-gold-400"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 90, damping: 20, mass: 0.9 }
          }
        >
          {/* Glossy top highlight */}
          <span
            aria-hidden="true"
            className="absolute inset-x-1 top-[3px] h-[5px] rounded-full bg-white/45"
          />
        </motion.div>
      </div>

      {onMarkAsRead && (
        <motion.button
          type="button"
          onClick={onMarkAsRead}
          disabled={hasRead || updating}
          whileTap={reduceMotion || hasRead || updating ? undefined : { scale: 0.95 }}
          transition={{ type: "spring", stiffness: 520, damping: 17 }}
          className="btn-press mt-4 min-h-[48px] w-full rounded-2xl border-b-4 border-b-palm-900/60 bg-gradient-to-br from-palm-500 to-palm-700 px-5 py-2.5 font-display font-bold text-white shadow-palm-glow disabled:cursor-default disabled:from-gold-400 disabled:to-gold-500 disabled:text-palm-950 disabled:opacity-90"
        >
          {hasRead ? "Completed ✓" : updating ? "Saving…" : "Mark as read"}
        </motion.button>
      )}
    </div>
  );
}

export default ProgressBar;
