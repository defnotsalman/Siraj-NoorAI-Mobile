import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, NotebookPen } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { getMistakeRows } from '../services/recitationHistory';
import { getLocalMistakes, groupMistakes } from '../services/mistakeNotebook';
import NoorMascot from '../components/NoorMascot';
import { Stagger, SkeletonCard } from '../components/motion';

// ─────────────────────────────────────────────────────────────────────────────
// MistakeNotebook — "Galtiyon ki Copy" (Phase 14). Recitation mistakes
// grouped by Tajweed rule with the actual words, counts, and a targeted
// drill link. Data: Supabase mistake rows, else the same-phone local copy.
// No recordings are stored in the app, so no replay is offered (honest UI).
// ─────────────────────────────────────────────────────────────────────────────

export default function MistakeNotebook() {
  const { user } = useAuth();
  const [groups, setGroups] = useState(null);
  const [source, setSource] = useState(null);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      const remote = await getMistakeRows(user.id);
      if (cancelled) return;
      if (remote.length > 0) {
        setGroups(groupMistakes(remote));
        setSource('account');
      } else {
        const local = getLocalMistakes();
        setGroups(groupMistakes(local));
        setSource(local.length > 0 ? 'phone' : null);
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  if (groups === null) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        <NoorMascot state="thinking" size={88} className="mx-auto" />
        <SkeletonCard /><SkeletonCard />
      </div>
    );
  }

  const total = groups.reduce((n, g) => n + g.count, 0);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-black text-palm-900 dark:text-white mb-2 flex items-center gap-3">
          <NotebookPen className="text-gold-500" />
          Galtiyon ki Copy
        </h1>
        <p className="text-slate-600 dark:text-slate-300">
          Tumhari tilawat ki galtiyan Tajweed ke qawaid ke hisaab se yahan jama hain.
          Jo qaida sab se zyada galat hota hai, pehle usi ki mashq karo.
        </p>
        {source === 'phone' && (
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2">
            Ye galtiyan is phone par save hain.
          </p>
        )}
      </div>

      {total === 0 ? (
        <div className="card-surface rounded-[2rem] p-8 text-center">
          <NoorMascot state="happy" size={116} className="mx-auto mb-4" />
          <h2 className="text-palm-900 dark:text-white font-bold text-lg mb-2">Abhi koi galti save nahi hui</h2>
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-6">
            Koi Surah kholo, mic daba kar tilawat karo — jo alfaaz galat honge wo yahan qaiday ke saath nazar ayenge.
          </p>
          <Link
            to="/quran"
            className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press"
          >
            Quran kholo <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <Stagger className="space-y-4">
          {groups.map((g) => (
            <section key={g.rule} className="card-surface rounded-[2rem] p-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
              <div className="flex items-center justify-between flex-wrap gap-3 mb-1">
                <h2 className="text-xl font-black text-palm-800 dark:text-gold-300">{g.name}</h2>
                <span className="text-sm font-black bg-gold-400/15 text-gold-700 dark:text-gold-300 px-3.5 py-1.5 rounded-full border border-gold-400/40">
                  {g.count} martaba galti
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-sm mb-4">{g.kidText}</p>
              <ul className="flex flex-wrap gap-2 mb-5">
                {g.words.slice(0, 12).map((w, i) => (
                  <li
                    key={`${w.word}-${i}`}
                    className="inline-flex items-center gap-2 bg-palm-600/5 dark:bg-palm-400/10 border border-palm-600/20 dark:border-palm-400/25 rounded-2xl px-3.5 py-2"
                  >
                    <span className="font-quran text-xl text-palm-950 dark:text-white" dir="rtl">{w.word}</span>
                    {w.letter && <span className="text-xs font-bold text-gold-700 dark:text-gold-300">harf: {w.letter}</span>}
                    {w.surah && w.ayah && (
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Surah {w.surah}:{w.ayah}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <Link
                to="/tajweed-practice"
                className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press"
              >
                {g.name} ki mashq karo <ArrowRight size={16} />
              </Link>
            </section>
          ))}
          <p className="text-xs text-slate-500 dark:text-slate-400 px-2">
            Note: tumhari awaaz ki recording app mein save nahi hoti, is liye yahan apni awaaz dobara sunna mumkin nahi.
            Alfaaz aur qaida dekh kar mashq karna hi behtareen tareeqa hai.
          </p>
        </Stagger>
      )}
    </div>
  );
}
