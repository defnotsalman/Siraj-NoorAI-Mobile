import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookMarked, ArrowRight, RotateCcw } from 'lucide-react';
import { HIFZ_SURAHS, HIFZ_TOTAL } from '../data/hifzSurahs';
import {
  HIFZ_LOG_EVENT,
  dateKey,
  getHifzLog,
  hifzCounts,
  hifzEncouragement,
} from '../services/hifzLog';

// ─────────────────────────────────────────────────────────────────────────────
// HifzCard — Home entry card for the Hifz Tracker (Phase 11). Shows how
// many of the 38 surahs are memorized and flags any due for revision
// today ("Aaj dohrana hai"). Purely local data (services/hifzLog.js);
// listens for hifzLogUpdated so it refreshes the moment a status changes
// on the tracker page — same pattern as PrayerCard.
// ─────────────────────────────────────────────────────────────────────────────

export default function HifzCard() {
  const [counts, setCounts] = useState(() => hifzCounts(getHifzLog(), HIFZ_SURAHS, dateKey()));

  useEffect(() => {
    const refresh = () => setCounts(hifzCounts(getHifzLog(), HIFZ_SURAHS, dateKey()));
    window.addEventListener(HIFZ_LOG_EVENT, refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener(HIFZ_LOG_EVENT, refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return (
    <div className="h-full">
      <div className="card-surface rounded-[1.75rem] p-6 relative overflow-hidden h-full flex flex-col">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div className="absolute -top-6 -right-6 w-44 h-44 pattern-islamic opacity-70 pointer-events-none" />
        <div className="relative z-10 flex flex-col flex-1">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
            <div className="flex items-center gap-2 text-palm-700 dark:text-gold-300 font-black uppercase tracking-wider text-sm">
              <span className="w-9 h-9 rounded-full bg-gold-400/20 border border-gold-400/40 flex items-center justify-center">
                <BookMarked size={18} className="text-gold-600 dark:text-gold-400" />
              </span>
              Mera Hifz
              <span className="text-[10px] bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-2.5 py-0.5 rounded-full border border-palm-600/20 dark:border-palm-400/30 normal-case tracking-normal font-bold">
                Hifz Tracker
              </span>
            </div>
            <span className="text-sm font-black bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-4 py-1.5 rounded-full border border-palm-600/20 dark:border-palm-400/30">
              {counts.memorized} of {HIFZ_TOTAL} yaad
            </span>
          </div>

          <div className="w-full bg-palm-600/10 dark:bg-white/10 h-4 rounded-full overflow-hidden mb-4">
            <div
              className="bg-gradient-to-r from-palm-500 to-palm-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${(counts.memorized / HIFZ_TOTAL) * 100}%` }}
            />
          </div>

          {counts.dueToday > 0 ? (
            <p className="flex items-center gap-2 text-gold-700 dark:text-gold-300 font-bold text-base mb-5 bg-gold-100/70 dark:bg-gold-400/10 border border-gold-400/30 rounded-2xl px-4 py-3">
              <RotateCcw size={18} className="shrink-0" />
              Aaj {counts.dueToday} surah dohrana hai — dohra lo, yaad pakki ho jayegi.
            </p>
          ) : (
            <p className="text-slate-600 dark:text-slate-300 text-base font-medium mb-5">
              {hifzEncouragement(counts.memorized, HIFZ_TOTAL)}
              {counts.learning > 0 && ` Abhi ${counts.learning} surah seekh rahe ho.`}
            </p>
          )}

          <Link
            to="/hifz"
            className="inline-flex items-center gap-2 min-h-[48px] mt-auto self-start px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press"
          >
            Hifz Tracker kholo <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
