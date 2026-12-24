import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Gamepad2, Palette, RotateCcw, Star, Trophy } from 'lucide-react';
import API_BASE from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { updateUserProfile } from '../services/profile';
import { DRILL_AYAHS, DRILL_POOL_SIZE } from '../data/drillAyahs';
import { colorizeTajweed } from '../utils/tajweedColors';
import NoorMascot from '../components/NoorMascot';
import { Stagger, celebrateStars } from '../components/motion';
import {
  DRILL_RULES,
  ROUNDS_PER_SESSION,
  XP_PER_CORRECT,
  buildDrillRounds,
  createRoundState,
  ruleById,
  tapWord,
} from '../utils/tajweedDrill';

// ─────────────────────────────────────────────────────────────────────────────
// TajweedPractice — "Tajweed Practice" (Phase 9). Two parts, client-only:
//
//   Seekho — one card per rule (Qalqalah, Ghunnah, Noon Sakinah, Madd) with
//     a simple Roman-Urdu explanation and a REAL example word, coloured with
//     the Phase 4 colouriser (same colours as the Tajweed Colours legend).
//   Khelo — a 5-round drill: a short real ayah is shown (text fetched from
//     the app's own Quran API, like DailyAyah — never hand-written) and the
//     child taps the word carrying the asked rule. Phase 10 pool: 72 short
//     ayahs (3–7 words) from Surah 1 + Juz' Amma, balanced 18 per rule, so
//     repeat sessions reshuffle instead of repeating the same 12 ayahs.
//     Correct first tap = +2 XP, wrong tap = a gentle "dobara koshish karo",
//     never a punishment. Rounds only ever ask about rules the detector
//     actually found in that ayah (see utils/tajweedDrill.js); drill progress
//     lives in memory only for the session — no new Supabase table, no
//     persistence.
// ─────────────────────────────────────────────────────────────────────────────

function ColouredWord({ word }) {
  const segments = colorizeTajweed(word);
  return (
    <span dir="rtl" className="font-quran">
      {segments.map((seg, i) =>
        seg.className ? (
          <span key={i} className={`tajweed ${seg.className}`}>
            {seg.text}
          </span>
        ) : (
          <span key={i}>{seg.text}</span>
        ),
      )}
    </span>
  );
}

function encouragementFor(score, total) {
  if (score === total) return 'SubhanAllah! Saare jawab sahi — tum Tajweed Star ho.';
  if (score >= Math.ceil(total * 0.6)) return 'MashAllah! Bohat khoob — bas thora sa aur.';
  if (score >= 1) return 'Bohat achha! Seekho wale cards dobara parho aur phir khelo.';
  return 'Koi baat nahi! Seekho wale cards parho — har koshish ek seekh hai 🌱';
}

export default function TajweedPractice() {
  const { user, profile, refreshProfile } = useContext(AuthContext);
  const [mode, setMode] = useState('learn'); // 'learn' | 'play'
  const [ayahs, setAyahs] = useState(null); // fetched [{ surah, ayah, surahName, text }]
  const [loadingAyahs, setLoadingAyahs] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const [rounds, setRounds] = useState([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [roundState, setRoundState] = useState(null);
  const [score, setScore] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Fetch the 72 drill-pool ayahs' texts from the app's own Quran API
  // (same endpoint DailyAyah uses) — one fetch per surah, in parallel.
  const loadAyahs = async () => {
    setLoadingAyahs(true);
    setLoadError(null);
    try {
      const surahNumbers = [...new Set(DRILL_AYAHS.map((a) => a.surah))];
      const bySurah = {};
      await Promise.all(
        surahNumbers.map(async (n) => {
          const res = await fetch(`${API_BASE}/api/quran/surah/${n}`);
          if (!res.ok) return;
          const data = await res.json();
          bySurah[n] = data?.ayahs || [];
        }),
      );
      const loaded = DRILL_AYAHS.map((entry) => {
        const found = (bySurah[entry.surah] || []).find((a) => a.numberInSurah === entry.ayah);
        return found ? { ...entry, text: found.text } : null;
      }).filter(Boolean);
      if (loaded.length === 0) throw new Error('No ayahs loaded');
      setAyahs(loaded);
      return loaded;
    } catch {
      setLoadError('Ayahs load nahi hui — internet check karo aur dobara koshish karo 🌙');
      return null;
    } finally {
      setLoadingAyahs(false);
    }
  };

  const startSession = (loadedAyahs) => {
    const built = buildDrillRounds(loadedAyahs, ROUNDS_PER_SESSION);
    if (built.length === 0) {
      setLoadError('Is waqt koi drill nahi ban saki — dobara koshish karo 🌙');
      return;
    }
    setRounds(built);
    setRoundIndex(0);
    setRoundState(createRoundState(built[0]));
    setScore(0);
    setXpEarned(0);
    setFinished(false);
    setFeedback(null);
  };

  const startPlaying = async () => {
    setMode('play');
    const loaded = ayahs || (await loadAyahs());
    if (loaded) startSession(loaded);
  };

  // XP — the app's existing pattern (see Quiz.jsx / Prayers.jsx): local
  // mirror first, then updateUserProfile, then refreshProfile.
  const awardXp = (amount) => {
    if (!user?.id) return;
    const currentXp = Math.max(profile?.xp || 0, Number(localStorage.getItem(`userXp_${user.id}`) || 0));
    const newXp = currentXp + amount;
    try {
      localStorage.setItem(`userXp_${user.id}`, newXp.toString());
    } catch {
      /* best-effort mirror */
    }
    updateUserProfile(user.id, { xp: newXp })
      .then(() => {
        if (refreshProfile) refreshProfile();
      })
      .catch((err) => console.error('Failed to save drill XP', err));
  };

  const handleTap = (wordIndex) => {
    if (!roundState) return;
    const result = tapWord(roundState, wordIndex);
    setRoundState(result.state);
    if (result.correct) {
      setScore((s) => s + 1);
      setXpEarned((x) => x + result.xpAwarded);
      awardXp(result.xpAwarded);
      celebrateStars();
      setFeedback({ kind: 'correct', text: `MashAllah! Sahi jawab! ⭐ +${result.xpAwarded} XP` });
    } else if (!result.alreadyAnswered) {
      setFeedback({ kind: 'retry', text: 'Dobara koshish karo — tum kar sakte ho.' });
    }
  };

  const handleNext = () => {
    if (roundIndex + 1 >= rounds.length) {
      setFinished(true);
      return;
    }
    const nextIndex = roundIndex + 1;
    setRoundIndex(nextIndex);
    setRoundState(createRoundState(rounds[nextIndex]));
    setFeedback(null);
  };

  const currentRound = rounds[roundIndex];
  const currentRule = currentRound ? ruleById(currentRound.ruleId) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 pt-8 md:pt-12 pb-16">
      {/* Header */}
      <div className="text-center mb-8">
        <NoorMascot state="thinking" size={100} className="mx-auto mb-3" />
        <span className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-gold-700 dark:text-gold-300 bg-gold-400/15 border border-gold-400/40 px-3 py-1 rounded-full mb-3">
          <Palette size={14} /> Tajweed Practice
        </span>
        <h1 className="text-4xl md:text-5xl font-black font-display text-palm-950 dark:text-white mb-2">
          Seekho aur Khelo! 🎨
        </h1>
        <p className="text-slate-600 dark:text-slate-300 text-base md:text-lg font-medium">
          Pehle har rang seekho, phir ayah mein woh lafz dhoondo — har sahi jawab par{' '}
          <Star size={15} className="inline text-gold-500 -mt-0.5" /> {XP_PER_CORRECT} XP!
        </p>
      </div>

      {/* Mode toggle — Phase 5 segmented pill control, as in SurahDetails */}
      <div className="flex justify-center mb-8">
        <div className="segmented" role="group" aria-label="Tajweed practice mode">
          <button
            type="button"
            onClick={() => setMode('learn')}
            className={`segmented-btn ${mode === 'learn' ? 'segmented-btn-active' : ''}`}
          >
            <BookOpen size={16} /> Seekho
          </button>
          <button
            type="button"
            onClick={startPlaying}
            className={`segmented-btn ${mode === 'play' ? 'segmented-btn-active-gold' : ''}`}
          >
            <Gamepad2 size={16} /> Khelo
          </button>
        </div>
      </div>

      {mode === 'learn' && (
        <>
          <Stagger itemClassName="h-full" className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6 mb-6">
            {DRILL_RULES.map((rule) => (
              <div
                key={rule.id}
                className="card-surface rounded-[2rem] p-6 md:p-7 relative overflow-hidden"
                style={{ borderTop: `6px solid ${rule.color}` }}
              >
                <div className="flex items-center gap-3 mb-3">
                  <span
                    className="w-11 h-11 rounded-full flex items-center justify-center text-xl font-black font-display text-white shrink-0"
                    style={{ backgroundColor: rule.color }}
                  >
                    {rule.name.charAt(0)}
                  </span>
                  <h2 className="text-2xl font-black font-display text-palm-950 dark:text-white">{rule.name}</h2>
                </div>

                <p className="text-slate-600 dark:text-slate-300 text-base font-medium leading-relaxed mb-4">
                  {rule.kidText}
                </p>

                {rule.subRules && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {rule.subRules.map((sub) => (
                      <span
                        key={sub.name}
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-bold border"
                        style={{ color: sub.color, borderColor: `${sub.color}55`, backgroundColor: `${sub.color}14` }}
                        title={sub.kidText}
                      >
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: sub.color }} />
                        {sub.name}
                      </span>
                    ))}
                  </div>
                )}

                <div className="bg-cream-100 dark:bg-white/5 border border-palm-900/10 dark:border-white/10 rounded-2xl px-4 py-3">
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Misaal • {rule.example.source}
                  </p>
                  <p className="text-3xl md:text-4xl text-palm-950 dark:text-white leading-[1.9] text-right">
                    <ColouredWord word={rule.example.word} />
                  </p>
                </div>
              </div>
            ))}
          </Stagger>

          <div className="text-center">
            <button
              type="button"
              onClick={startPlaying}
              className="inline-flex items-center gap-2 min-h-[52px] px-8 py-3 rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-palm-950 font-black text-base shadow-gold-glow btn-press"
            >
              <Gamepad2 size={20} /> Ab khelo — 5 rounds!
            </button>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-3">
              Har round mein ek chhoti si ayah aayegi — sahi lafz par tap karo! {DRILL_POOL_SIZE} ayahs ka pool
              hai, to har dafa naye rounds milenge.
            </p>
          </div>
        </>
      )}

      {mode === 'play' && (
        <>
          {loadingAyahs && (
            <div className="min-h-[40vh] flex flex-col justify-center items-center text-center">
              <NoorMascot state="thinking" size={96} className="mb-4" />
              <p className="text-lg font-bold text-palm-950 dark:text-white">Ayahs tayyar ho rahi hain… 🌙</p>
            </div>
          )}

          {loadError && !loadingAyahs && (
            <div className="card-surface rounded-[2rem] p-8 text-center max-w-xl mx-auto">
              <p className="text-lg font-bold text-palm-950 dark:text-white mb-4">{loadError}</p>
              <button
                type="button"
                onClick={async () => {
                  const loaded = await loadAyahs();
                  if (loaded) startSession(loaded);
                }}
                className="inline-flex items-center gap-2 min-h-[52px] px-8 py-3 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-base shadow-palm-glow btn-press"
              >
                <RotateCcw size={18} /> Dobara koshish karo
              </button>
            </div>
          )}

          {!loadingAyahs && !loadError && finished && (
            <div className="card-surface rounded-[2rem] p-8 md:p-10 text-center max-w-2xl mx-auto relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
              <div className="w-24 h-24 mx-auto bg-gold-400/15 border border-gold-400/40 rounded-full flex items-center justify-center mb-5">
                <Trophy size={48} className="text-gold-500" />
              </div>
              <h2 className="text-3xl md:text-4xl font-black font-display text-palm-950 dark:text-white mb-2">
                Drill mukammal! 🎉
              </h2>
              <p className="text-6xl font-black font-display text-gradient-brand mb-3">
                {score} / {rounds.length}
              </p>
              <p className="text-gold-700 dark:text-gold-300 font-bold text-base md:text-lg mb-2">
                ⭐ +{xpEarned} XP milay!
              </p>
              <p className="text-slate-600 dark:text-slate-300 text-base font-medium mb-8">
                {encouragementFor(score, rounds.length)}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => startSession(ayahs)}
                  className="inline-flex items-center justify-center gap-2 min-h-[52px] px-8 py-3 rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-palm-950 font-black text-base shadow-gold-glow btn-press"
                >
                  <RotateCcw size={18} /> Dobara khelo
                </button>
                <button
                  type="button"
                  onClick={() => setMode('learn')}
                  className="inline-flex items-center justify-center gap-2 min-h-[52px] px-8 py-3 rounded-full bg-cream-100 dark:bg-white/5 border border-palm-900/15 dark:border-white/10 text-palm-950 dark:text-white font-bold text-base btn-press"
                >
                  <BookOpen size={18} /> Seekho wapas jao
                </button>
              </div>
            </div>
          )}

          {!loadingAyahs && !loadError && !finished && currentRound && currentRule && (
            <div className="max-w-3xl mx-auto">
              {/* Progress */}
              <div className="flex justify-between items-center text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
                <span>
                  Round {roundIndex + 1} of {rounds.length}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Star size={13} className="text-gold-500 fill-gold-500" /> {score} sahi • +{xpEarned} XP
                </span>
              </div>
              <div className="w-full h-2.5 bg-palm-600/10 dark:bg-white/10 rounded-full overflow-hidden mb-6">
                <div
                  className="h-full bg-gradient-to-r from-gold-400 to-gold-500 rounded-full transition-all duration-500"
                  style={{ width: `${(roundIndex / rounds.length) * 100}%` }}
                />
              </div>

              <div className="card-surface rounded-[2rem] p-6 md:p-8 relative overflow-hidden">
                <div
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{ background: `linear-gradient(to right, transparent, ${currentRule.color}, transparent)` }}
                />

                {/* Question */}
                <div className="flex items-center gap-3 mb-5 flex-wrap">
                  <span
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full text-sm font-black text-white"
                    style={{ backgroundColor: currentRule.color }}
                  >
                    {currentRule.name}
                  </span>
                  <h2 className="text-xl md:text-2xl font-black font-display text-palm-950 dark:text-white">
                    {currentRule.question}
                  </h2>
                </div>

                {/* Ayah words — plain (NOT pre-coloured: that would give the answer away) */}
                <div dir="rtl" className="flex flex-wrap justify-center gap-2 md:gap-3 mb-2">
                  {currentRound.words.map((w, idx) => {
                    const isTried = roundState?.tried.includes(idx);
                    const isCorrect = roundState?.answered && roundState.correctWord === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleTap(idx)}
                        disabled={roundState?.answered || isTried}
                        className={`font-quran text-3xl md:text-4xl leading-[1.9] min-h-[64px] px-4 py-2 rounded-2xl border-2 transition-all btn-press ${
                          isCorrect
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
                            : isTried
                              ? 'bg-rose-500/10 border-rose-300/50 text-slate-400 dark:text-slate-500 opacity-60'
                              : 'bg-cream-100 dark:bg-white/5 border-palm-900/10 dark:border-white/10 text-palm-950 dark:text-white hover:border-gold-400/70 hover:bg-gold-100/50 dark:hover:bg-gold-400/10'
                        }`}
                      >
                        {w.word}
                      </button>
                    );
                  })}
                </div>

                <p className="text-center text-xs font-bold text-slate-500 dark:text-slate-400 mb-5">
                  Surah {currentRound.surahName} • Ayah {currentRound.ayah}
                </p>

                {/* Feedback */}
                {feedback && (
                  <p
                    className={`text-center font-black text-base md:text-lg mb-5 px-4 py-3 rounded-2xl border ${
                      feedback.kind === 'correct'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
                        : 'bg-gold-100/70 dark:bg-gold-400/10 border-gold-400/30 text-gold-700 dark:text-gold-300'
                    }`}
                  >
                    {feedback.text}
                  </p>
                )}

                {/* Next / finish */}
                {roundState?.answered && (
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center justify-center gap-2 min-h-[52px] px-8 py-3 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-base shadow-palm-glow btn-press"
                    >
                      {roundIndex + 1 >= rounds.length ? (
                        <>
                          <Trophy size={18} /> Nateeja dekho!
                        </>
                      ) : (
                        <>
                          Agla round <ArrowRight size={18} />
                        </>
                      )}
                    </button>
                    <Link
                      to={`/quran/${currentRound.surah}?ayah=${currentRound.ayah}`}
                      className="inline-flex items-center justify-center gap-2 min-h-[52px] px-8 py-3 rounded-full bg-cream-100 dark:bg-white/5 border border-palm-900/15 dark:border-white/10 text-palm-950 dark:text-white font-bold text-base btn-press"
                    >
                      <BookOpen size={18} /> Poori Surah parho
                    </Link>
                  </div>
                )}

                {!roundState?.answered && (
                  <p className="text-center text-slate-500 dark:text-slate-400 text-sm font-medium">
                    Sahi lafz par tap karo — ghalat tap par koi saza nahi, bas dobara koshish karo! 😊
                  </p>
                )}
              </div>

              <Link
                to="/"
                className="inline-flex items-center gap-2 mt-6 min-h-[44px] px-5 py-2 rounded-full text-sm font-bold text-slate-500 dark:text-slate-400 hover:text-palm-700 dark:hover:text-white"
              >
                <ArrowLeft size={16} /> Home wapas jao
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
