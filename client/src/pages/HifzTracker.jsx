import { useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookMarked, BookOpen, Check, RotateCcw, Sprout, Star } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { updateUserProfile } from '../services/profile';
import { HIFZ_SURAHS, HIFZ_TOTAL } from '../data/hifzSurahs';
import NoorMascot from '../components/NoorMascot';
import { Stagger, CountUp, ProgressRing } from '../components/motion';
import {
  HIFZ_LOG_EVENT,
  STATUS_LEARNING,
  STATUS_MEMORIZED,
  STATUS_NOT_STARTED,
  XP_PER_SURAH_MEMORIZED,
  dateKey,
  dueSurahNumbers,
  getHifzLog,
  hifzCounts,
  hifzEncouragement,
  markRevisionDone,
  setSurahStatus,
  statusOf,
} from '../services/hifzLog';

// ─────────────────────────────────────────────────────────────────────────────
// HifzTracker — kids' memorization tracker (Phase 11) for Surah Al-Fatiha +
// Juz' Amma (38 surahs, data/hifzSurahs.js). Each surah: not started /
// seekh raha hoon (learning) / yaad ho gayi (memorized). Memorized surahs
// come back for revision — first after 3 days, then every 7 days after a
// revision is marked done (services/hifzLog.js). Data is localStorage-only,
// like the Namaz tracker, so it needs no new Supabase table. First time a
// surah is marked memorized awards XP (same pattern as Prayers.jsx:
// localStorage `userXp_<id>` mirror + updateUserProfile); flipping status
// back and forth never re-awards and never removes XP.
// ─────────────────────────────────────────────────────────────────────────────

const FILTERS = [
  { id: 'all', label: 'Saari' },
  { id: STATUS_LEARNING, label: 'Seekh raha hoon' },
  { id: STATUS_MEMORIZED, label: 'Yaad ho gayi' },
  { id: STATUS_NOT_STARTED, label: 'Abhi shuru nahi' },
];

const STATUS_BUTTONS = [
  { id: STATUS_NOT_STARTED, label: 'Shuru nahi', Icon: Sprout },
  { id: STATUS_LEARNING, label: 'Seekh raha hoon', Icon: BookOpen },
  { id: STATUS_MEMORIZED, label: 'Yaad ho gayi', Icon: Check },
];

export default function HifzTracker() {
  const { user, profile, refreshProfile } = useContext(AuthContext);
  const [log, setLog] = useState(() => getHifzLog());
  const [filter, setFilter] = useState('all');
  const [justAwarded, setJustAwarded] = useState(false);

  useEffect(() => {
    const refresh = () => setLog(getHifzLog());
    window.addEventListener(HIFZ_LOG_EVENT, refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener(HIFZ_LOG_EVENT, refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const today = dateKey();
  const counts = useMemo(() => hifzCounts(log, HIFZ_SURAHS, today), [log, today]);
  const dueNumbers = useMemo(() => dueSurahNumbers(log, today), [log, today]);
  const dueSurahs = dueNumbers
    .map((n) => HIFZ_SURAHS.find((s) => s.number === n))
    .filter(Boolean);
  const visible = HIFZ_SURAHS.filter(
    (s) => filter === 'all' || statusOf(log, s.number) === filter
  );

  const awardXp = () => {
    if (!user?.id) return;
    const currentXp = Math.max(profile?.xp || 0, Number(localStorage.getItem(`userXp_${user.id}`) || 0));
    const newXp = currentXp + XP_PER_SURAH_MEMORIZED;
    try {
      localStorage.setItem(`userXp_${user.id}`, newXp.toString());
    } catch {
      /* best-effort mirror */
    }
    updateUserProfile(user.id, { xp: newXp })
      .then(() => {
        if (refreshProfile) refreshProfile();
      })
      .catch((err) => console.error('Failed to save hifz XP', err));
    setJustAwarded(true);
    setTimeout(() => setJustAwarded(false), 2500);
  };

  const handleStatus = (surahNumber, status) => {
    const { firstMemorized } = setSurahStatus(surahNumber, status);
    if (firstMemorized) awardXp();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 pt-8 md:pt-12 pb-16">
      {/* Header */}
      <div className="text-center mb-8">
        <NoorMascot state="happy" size={104} className="mx-auto mb-3" />
        <span className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-gold-700 dark:text-gold-300 bg-gold-400/15 border border-gold-400/40 px-3 py-1 rounded-full mb-3">
          <BookMarked size={14} /> Hifz Tracker
        </span>
        <h1 className="text-4xl md:text-5xl font-black font-display text-palm-950 dark:text-white mb-2">
          Mera Hifz
        </h1>
        <p className="text-slate-600 dark:text-slate-300 text-base md:text-lg font-medium">
          Surah yaad ho jaye to &quot;Yaad ho gayi&quot; dabao — har surah par{' '}
          <Star size={15} className="inline text-gold-500 -mt-0.5" /> {XP_PER_SURAH_MEMORIZED} XP!
        </p>
      </div>

      {/* Progress */}
      <div className="card-surface rounded-[2rem] p-6 md:p-8 relative overflow-hidden mb-6">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
          <h2 className="text-xl md:text-2xl font-black font-display text-palm-950 dark:text-white">
            Kitni suratein yaad hain?
          </h2>
          <span className="text-sm font-black bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-4 py-1.5 rounded-full border border-palm-600/20 dark:border-palm-400/30">
            <CountUp value={counts.memorized} /> of {HIFZ_TOTAL} yaad
          </span>
          <ProgressRing value={counts.memorized} max={HIFZ_TOTAL} size={68} />
        </div>
        <div className="w-full bg-palm-600/10 dark:bg-white/10 h-4 rounded-full overflow-hidden mb-5">
          <div
            className="bg-gradient-to-r from-palm-500 to-palm-600 h-full rounded-full transition-all duration-500"
            style={{ width: `${(counts.memorized / HIFZ_TOTAL) * 100}%` }}
          />
        </div>
        <p className="text-gold-700 dark:text-gold-300 font-semibold text-base md:text-lg bg-gold-100/70 dark:bg-gold-400/10 border border-gold-400/30 rounded-2xl px-4 py-3">
          {hifzEncouragement(counts.memorized, HIFZ_TOTAL)}
          {counts.learning > 0 && ` Abhi ${counts.learning} surah seekh rahe ho — shabash!`}
        </p>
        {justAwarded && (
          <p className="text-center text-palm-700 dark:text-palm-300 font-black text-sm mt-4 animate-fade-in-up">
            ⭐ +{XP_PER_SURAH_MEMORIZED} XP milay! MashAllah, surah yaad ho gayi!
          </p>
        )}
      </div>

      {/* Revision due today */}
      {dueSurahs.length > 0 && (
        <div className="card-surface rounded-[2rem] p-6 md:p-8 relative overflow-hidden mb-6 border-2 border-gold-400/60">
          <h2 className="text-xl md:text-2xl font-black font-display text-palm-950 dark:text-white mb-1 flex items-center gap-2">
            <RotateCcw size={22} className="text-gold-600 dark:text-gold-400" /> Aaj dohrana hai 🔁
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-5">
            Yeh suratein aaj dohra lo taake yaad pakki rahe. Dohrane ke baad &quot;Dohra liya&quot; dabao —
            phir 7 din baad dobara yaad dilayenge.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {dueSurahs.map((surah) => (
              <div
                key={surah.number}
                className="flex items-center gap-3 rounded-3xl px-4 py-3 bg-gold-100/60 dark:bg-gold-400/10 border border-gold-400/40"
              >
                <span className="w-11 h-11 shrink-0 rounded-2xl bg-gold-400/25 border border-gold-400/50 flex items-center justify-center font-black text-palm-800 dark:text-gold-200">
                  {surah.number}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-black font-display text-palm-950 dark:text-white leading-tight">
                    {surah.name}
                  </span>
                  <Link
                    to={`/quran/${surah.number}`}
                    className="text-sm font-bold text-palm-700 dark:text-palm-300 underline underline-offset-2"
                  >
                    Parh kar dohrao
                  </Link>
                </span>
                <button
                  onClick={() => markRevisionDone(surah.number)}
                  className="shrink-0 min-h-[48px] px-4 py-2 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press cursor-pointer"
                >
                  Dohra liya ✓
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={`min-h-[48px] px-5 py-2 rounded-full text-sm font-black border-2 transition-all btn-press cursor-pointer ${
              filter === f.id
                ? 'bg-gradient-to-r from-palm-600 to-palm-500 text-white border-gold-400/60 shadow-palm-glow'
                : 'bg-cream-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 border-palm-600/15 dark:border-white/10 hover:border-palm-500/50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Surah list */}
      {visible.length === 0 ? (
        <p className="text-center text-slate-500 dark:text-slate-400 font-medium py-10">
          Is list mein abhi koi surah nahi — &quot;Saari&quot; dabao aur ek surah chuno 🌱
        </p>
      ) : (
        <Stagger itemClassName="h-full" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visible.map((surah) => {
            const status = statusOf(log, surah.number);
            const entry = log[String(surah.number)];
            const isDue = dueNumbers.includes(surah.number);
            return (
              <div
                key={surah.number}
                className={`rounded-[1.75rem] p-5 border-2 transition-all ${
                  status === STATUS_MEMORIZED
                    ? 'bg-gradient-to-br from-palm-600 to-palm-500 border-gold-400/70 text-white shadow-palm-glow'
                    : 'card-surface border-palm-600/10 dark:border-white/10'
                }`}
              >
                <div className="flex items-center gap-4 mb-4">
                  <span
                    className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center font-black text-lg ${
                      status === STATUS_MEMORIZED
                        ? 'bg-white/15 text-gold-300'
                        : 'bg-palm-600/10 dark:bg-white/10 text-palm-700 dark:text-gold-300'
                    }`}
                  >
                    {surah.number}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span
                      className={`block text-xl font-black font-display leading-tight ${
                        status === STATUS_MEMORIZED ? 'text-white' : 'text-palm-950 dark:text-white'
                      }`}
                    >
                      {surah.name}
                      {isDue && <span className="ml-2 text-sm align-middle">🔁 aaj dohrana hai</span>}
                    </span>
                    <span
                      className={`block text-sm font-medium ${
                        status === STATUS_MEMORIZED ? 'text-palm-50/85' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {surah.ayahs} ayahs
                      {status === STATUS_MEMORIZED && entry?.nextRevisionAt && !isDue &&
                        ` • dohrana: ${entry.nextRevisionAt}`}
                      {status === STATUS_MEMORIZED && entry?.revisions > 0 &&
                        ` • ${entry.revisions} dafa dohra liya`}
                    </span>
                  </span>
                  <Link
                    to={`/quran/${surah.number}`}
                    className={`shrink-0 inline-flex items-center gap-1.5 min-h-[48px] px-4 py-2 rounded-full font-bold text-sm btn-press ${
                      status === STATUS_MEMORIZED
                        ? 'bg-gold-400 text-palm-950'
                        : 'bg-palm-600/10 dark:bg-white/10 text-palm-700 dark:text-palm-200 border border-palm-600/20 dark:border-white/15'
                    }`}
                  >
                    <BookOpen size={16} /> Parho
                  </Link>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {STATUS_BUTTONS.map(({ id, label, Icon }) => {
                    const active = status === id;
                    return (
                      <button
                        key={id}
                        onClick={() => handleStatus(surah.number, id)}
                        aria-pressed={active}
                        className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 min-h-[52px] px-2 py-2 rounded-2xl text-[13px] sm:text-sm font-black border-2 transition-all btn-press cursor-pointer ${
                          active
                            ? id === STATUS_MEMORIZED
                              ? 'bg-gold-400 border-gold-300 text-palm-950'
                              : 'bg-gradient-to-r from-palm-600 to-palm-500 border-gold-400/60 text-white shadow-palm-glow'
                            : status === STATUS_MEMORIZED
                              ? 'bg-white/10 border-white/25 text-white hover:border-gold-300/70'
                              : 'bg-cream-100 dark:bg-white/5 border-palm-600/15 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-palm-500/50'
                        }`}
                      >
                        <Icon size={17} strokeWidth={active ? 3.5 : 2.5} />
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </Stagger>
      )}
    </div>
  );
}
