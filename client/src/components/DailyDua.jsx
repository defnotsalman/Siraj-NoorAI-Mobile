import { HeartHandshake, Lightbulb } from 'lucide-react';
import { getDailyDua } from '../data/dailyDuas';

// ─────────────────────────────────────────────────────────────────────────────
// DailyDua — "Aaj ki Dua" card for Home (Phase 8), sitting right under the
// "Aaj ki Ayah" card and styled to match it. Static curated data
// (data/dailyDuas.js — famous masnoon duas only), deterministic daily
// rotation like DailyAyah. No fetch, so this card can never break Home.
// ─────────────────────────────────────────────────────────────────────────────

export default function DailyDua() {
  const dua = getDailyDua();

  return (
    <div id="aaj-ki-dua" className="h-full scroll-mt-24">
      <div className="card-surface rounded-[1.75rem] p-6 relative overflow-hidden h-full flex flex-col">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div className="absolute -top-6 -right-6 w-44 h-44 pattern-islamic opacity-70 pointer-events-none" />
        <HeartHandshake size={150} className="absolute -bottom-8 -left-8 text-palm-600/5 dark:text-gold-400/5 pointer-events-none" />
        <div className="relative z-10 flex flex-col flex-1">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
            <div className="flex items-center gap-2 text-palm-700 dark:text-gold-300 font-black uppercase tracking-wider text-sm">
              <span className="w-9 h-9 rounded-full bg-gold-400/20 border border-gold-400/40 flex items-center justify-center">
                <HeartHandshake size={18} className="text-gold-600 dark:text-gold-400" />
              </span>
              Aaj ki Dua
              <span className="text-[10px] bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-2.5 py-0.5 rounded-full border border-palm-600/20 dark:border-palm-400/30 normal-case tracking-normal font-bold">
                Dua of the Day
              </span>
            </div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {dua.occasion} • {dua.occasionEn}
            </span>
          </div>

          <p className="text-3xl md:text-4xl font-quran text-palm-950 dark:text-white text-right leading-[2.2] mb-4" dir="rtl">
            {dua.arabic}
          </p>

          <p className="text-gold-700 dark:text-gold-300 italic text-base md:text-lg mb-1" dir="ltr">
            “{dua.transliteration}”
          </p>
          <p className="text-slate-600 dark:text-slate-300 text-base md:text-lg leading-relaxed mb-1" dir="ltr">
            {dua.meaning}
          </p>
          <p className="text-slate-400 dark:text-slate-500 text-xs font-semibold mb-4">
            Source: {dua.source}
          </p>

          <p className="flex items-start gap-2 text-gold-700 dark:text-gold-300 text-sm md:text-base font-semibold bg-gold-100/70 dark:bg-gold-400/10 border border-gold-400/30 rounded-2xl px-4 py-3">
            <Lightbulb size={18} className="shrink-0 mt-0.5" />
            <span>{dua.note}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
