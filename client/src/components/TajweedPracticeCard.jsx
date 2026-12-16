import { Link } from 'react-router-dom';
import { Palette, ArrowRight } from 'lucide-react';
import { DRILL_RULES } from '../utils/tajweedDrill';
import { DRILL_POOL_SIZE } from '../data/drillAyahs';

// ─────────────────────────────────────────────────────────────────────────────
// TajweedPracticeCard — Home entry card for Tajweed Practice (Phase 9).
// Same card style as PrayerCard (Phase 8): gold hairline, pattern corner,
// one coloured dot per rule (the Phase 4 legend colours) and a CTA to
// /tajweed-practice. Static — no data to load, so Home can never break
// because of this card.
// ─────────────────────────────────────────────────────────────────────────────

export default function TajweedPracticeCard() {
  return (
    <div className="h-full">
      <div className="card-surface rounded-[1.75rem] p-6 relative overflow-hidden h-full flex flex-col">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div className="absolute -top-6 -right-6 w-44 h-44 pattern-islamic opacity-70 pointer-events-none" />
        <div className="relative z-10 flex flex-col flex-1">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
            <div className="flex items-center gap-2 text-palm-700 dark:text-gold-300 font-black uppercase tracking-wider text-sm">
              <span className="w-9 h-9 rounded-full bg-gold-400/20 border border-gold-400/40 flex items-center justify-center">
                <Palette size={18} className="text-gold-600 dark:text-gold-400" />
              </span>
              Tajweed Practice
              <span className="text-[10px] bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-2.5 py-0.5 rounded-full border border-palm-600/20 dark:border-palm-400/30 normal-case tracking-normal font-bold">
                Seekho &amp; Khelo
              </span>
            </div>
            <span className="text-sm font-black bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-4 py-1.5 rounded-full border border-palm-600/20 dark:border-palm-400/30">
              4 rules • {DRILL_POOL_SIZE} ayahs • 5 rounds
            </span>
          </div>

          <div className="flex flex-wrap gap-2 md:gap-3 mb-4">
            {DRILL_RULES.map((rule) => (
              <span
                key={rule.id}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full text-sm font-bold border bg-cream-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 border-palm-600/15 dark:border-white/10"
              >
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: rule.color }} />
                {rule.name}
              </span>
            ))}
          </div>

          <p className="text-slate-600 dark:text-slate-300 text-base font-medium mb-5">
            Har rang ek awaaz sikhata hai — pehle Seekho, phir ayah mein sahi lafz dhoondo aur ⭐ XP jeeto!
          </p>

          <Link
            to="/tajweed-practice"
            className="inline-flex items-center gap-2 min-h-[48px] mt-auto self-start px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press"
          >
            Tajweed Practice kholo <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
