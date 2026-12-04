import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MoonStar, ArrowRight, Lightbulb } from 'lucide-react';
import API_BASE from '../services/api';
import { getDailyAyah } from '../data/dailyAyahs';

// ─────────────────────────────────────────────────────────────────────────────
// DailyAyah — "Aaj ki Ayah" card for Home (Phase 4). The Arabic text and the
// English translation come from the app's own Quran API (same data as the
// Surah page); only the one-line reflection is written for kids. Fails
// silently (renders nothing) if the surah can't be loaded, so Home never
// breaks because of this card.
// ─────────────────────────────────────────────────────────────────────────────

export default function DailyAyah() {
  const entry = getDailyAyah();
  const [ayah, setAyah] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/api/quran/surah/${entry.surah}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const found = data?.ayahs?.find((a) => a.numberInSurah === entry.ayah);
        if (found) setAyah(found);
      })
      .catch(() => {
        /* offline / not built yet — card simply doesn't appear */
      });
    return () => {
      cancelled = true;
    };
  }, [entry.surah, entry.ayah]);

  if (!ayah) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 mt-6">
      <div className="glass-panel rounded-[2rem] p-6 md:p-8 border border-indigo-400/25 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-amber-500/10 pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
            <div className="flex items-center gap-2 text-indigo-300 font-black uppercase tracking-wider text-sm">
              <MoonStar size={20} className="text-amber-400" />
              Aaj ki Ayah
              <span className="text-[10px] bg-indigo-500/20 text-indigo-200 px-2.5 py-0.5 rounded-full border border-indigo-400/30 normal-case tracking-normal font-bold">
                Daily Ayah
              </span>
            </div>
            <span className="text-xs font-bold text-slate-400">
              Surah {entry.surahName} • Ayah {entry.ayah}
            </span>
          </div>

          <p className="text-3xl md:text-4xl font-quran text-white text-right leading-[2.2] mb-4" dir="rtl">
            {ayah.text}
          </p>

          {ayah.translation?.en && (
            <p className="text-slate-300 text-base md:text-lg leading-relaxed mb-3" dir="ltr">
              {ayah.translation.en}
            </p>
          )}

          <p className="flex items-start gap-2 text-amber-300/90 text-sm md:text-base font-medium mb-5">
            <Lightbulb size={18} className="shrink-0 mt-0.5" />
            <span>{entry.reflection}</span>
          </p>

          <Link
            to={`/quran/${entry.surah}?ayah=${entry.ayah}`}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 font-bold text-sm hover:bg-indigo-500/30 transition-colors"
          >
            Read the full Surah <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
