import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, BookCheck, Lock } from 'lucide-react';
import { CountUp } from "./motion";

/**
 * Animated progress bar (merged: PC status/button + animated bar).
 *   <ProgressBar />                                  → 35% "Reading Progress"
 *   <ProgressBar value={7} max={10} label="Hifz" />  → 70%
 * Legacy StoryDetails props: hasRead, onMarkAsRead, updating.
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
  const resolvedValue = value ?? (hasRead === undefined ? 35 : hasRead ? max : 25);
  const pct = Math.max(0, Math.min(100, max > 0 ? (resolvedValue / max) * 100 : 0));
  const legacy = hasRead !== undefined || onMarkAsRead;

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {legacy ? (
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-[var(--ink-2)] uppercase tracking-wider">Parhai</span>
          <span className={hasRead ? "text-[#047857] font-extrabold flex items-center gap-1.5 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20" : "text-[#8A5A00] font-extrabold flex items-center gap-1.5 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20"}>
            {hasRead ? (
              <>
                <CheckCircle2 size={13} className="text-[#047857]" /> Parh liya
              </>
            ) : (
              <>
                <Lock size={12} className="text-[#8A5A00]" /> Parh rahe ho
              </>
            )}
          </span>
        </div>
      ) : (
        <div className="flex items-baseline justify-between gap-3">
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
      )}

      <div
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || "Progress"}
        className="h-4 w-full overflow-hidden rounded-full bg-emerald-950/10 shadow-inner dark:bg-white/10"
      >
        <motion.div
          className="relative h-full rounded-full bg-[var(--green)]"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 90, damping: 20, mass: 0.9 }
          }
        >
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
          whileTap={reduceMotion || hasRead || updating ? undefined : { scale: 0.98 }}
          transition={{ type: "spring", stiffness: 520, damping: 17 }}
          className={`w-full py-3.5 px-4 rounded-2xl font-black text-sm transition-all duration-300 flex items-center justify-center gap-2.5 shadow-xl ${
            hasRead
              ? 'bg-emerald-500/15 text-[#047857] border border-emerald-500/30 cursor-default'
              : 'bg-emerald-400 text-slate-950 hover:scale-[1.02] cursor-pointer  border border-emerald-300/40'
          }`}
        >
          {hasRead ? (
            <>
              <CheckCircle2 size={20} className="text-[#047857]" />
              <span>Marked as Read (Quiz Unlocked)</span>
            </>
          ) : updating ? (
            <>
              <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></span>
              <span>Marking as Read...</span>
            </>
          ) : (
            <>
              <BookCheck size={20} className="text-slate-950" />
              <span>Mark as Read (+50 XP)</span>
            </>
          )}
        </motion.button>
      )}
    </div>
  );
}

export default ProgressBar;
