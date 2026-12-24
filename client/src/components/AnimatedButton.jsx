import { forwardRef } from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * Chunky springy button.
 *   variant: 'primary' (emerald, default) | 'gold' | 'ghost'
 * All other props (onClick, type, disabled, aria-*, …) pass through.
 * Extra classes via className are appended after the variant styles.
 */

const VARIANTS = {
  primary:
    "bg-gradient-to-br from-palm-500 to-palm-700 text-white shadow-palm-glow border-b-palm-900/60 hover:from-palm-400 hover:to-palm-600",
  gold:
    "bg-gradient-to-br from-gold-300 to-gold-500 text-palm-950 shadow-gold-glow border-b-gold-700/70 hover:from-gold-200 hover:to-gold-400",
  ghost:
    "bg-white/70 text-palm-800 border border-palm-900/15 border-b-palm-900/25 shadow-soft hover:bg-white dark:bg-white/10 dark:text-amber-50 dark:border-white/15 dark:border-b-white/25 dark:hover:bg-white/15",
};

const AnimatedButton = forwardRef(function AnimatedButton(
  { variant = "primary", className = "", type = "button", disabled, children, ...props },
  ref,
) {
  const reduceMotion = useReducedMotion();
  const interactive = !disabled && !reduceMotion;

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      className={`btn-press inline-flex min-h-[52px] select-none items-center justify-center gap-2 rounded-2xl border-b-4 px-6 py-3 font-display text-base font-bold leading-tight disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant] || VARIANTS.primary} ${className}`}
      whileHover={interactive ? { scale: 1.03, y: -1 } : undefined}
      whileTap={interactive ? { scale: 0.93, y: 2 } : undefined}
      transition={{ type: "spring", stiffness: 520, damping: 17, mass: 0.7 }}
      {...props}
    >
      {children}
    </motion.button>
  );
});

export default AnimatedButton;
