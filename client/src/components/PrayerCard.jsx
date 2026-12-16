import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MoonStar, ArrowRight, Check } from 'lucide-react';
import { PRAYERS, PRAYER_LOG_EVENT, getDayPrayers, encouragementFor } from '../services/prayerLog';

// ─────────────────────────────────────────────────────────────────────────────
// PrayerCard — Home entry card for the Namaz Tracker (Phase 8). Shows
// today's "X of 5" with one dot per prayer and links to /prayers. Purely
// local data (services/prayerLog.js); listens for prayerLogUpdated so it
// refreshes the moment a prayer is checked on the tracker page.
// ─────────────────────────────────────────────────────────────────────────────

export default function PrayerCard() {
  const [done, setDone] = useState(() => getDayPrayers());

  useEffect(() => {
    const refresh = () => setDone(getDayPrayers());
    window.addEventListener(PRAYER_LOG_EVENT, refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener(PRAYER_LOG_EVENT, refresh);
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
                <MoonStar size={18} className="text-gold-600 dark:text-gold-400" />
              </span>
              Aaj ki Namazain
              <span className="text-[10px] bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-2.5 py-0.5 rounded-full border border-palm-600/20 dark:border-palm-400/30 normal-case tracking-normal font-bold">
                Prayer Tracker
              </span>
            </div>
            <span className="text-sm font-black bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-4 py-1.5 rounded-full border border-palm-600/20 dark:border-palm-400/30">
              {done.length} of 5
            </span>
          </div>

          <div className="flex flex-wrap gap-2 md:gap-3 mb-4">
            {PRAYERS.map((prayer) => {
              const isDone = done.includes(prayer.id);
              return (
                <span
                  key={prayer.id}
                  className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full text-sm font-bold border ${
                    isDone
                      ? 'bg-gradient-to-r from-palm-600 to-palm-500 text-white border-gold-400/60'
                      : 'bg-cream-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 border-palm-600/15 dark:border-white/10'
                  }`}
                >
                  {isDone && <Check size={15} strokeWidth={3.5} className="text-gold-300" />}
                  {prayer.name}
                </span>
              );
            })}
          </div>

          <p className="text-slate-600 dark:text-slate-300 text-base font-medium mb-5">
            {encouragementFor(done.length)}
          </p>

          <Link
            to="/prayers"
            className="inline-flex items-center gap-2 min-h-[48px] mt-auto self-start px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press"
          >
            Namaz Tracker kholo <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
