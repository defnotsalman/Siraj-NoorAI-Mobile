import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, Check, ChevronLeft, ChevronRight, Volume2, X } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { updateUserProfile } from '../services/profile';
import MouthDiagram from '../components/qaida/MouthDiagram';
import NoorMascot from '../components/NoorMascot';
import { Stagger, ProgressRing, celebrateStars } from '../components/motion';
import { playQaidaAudio, playQaidaClip } from '../services/qaidaAudio';
import { getQaidaAutoplay } from '../services/trustPack';
import {
  HARAKAT,
  MAKHRAJ_GROUPS,
  MADD_SETS,
  PRACTICE_LETTERS,
  QAIDA_LESSONS,
  QAIDA_LETTERS,
  QAIDA_TOTAL,
  SHADDA_FORMS,
  SUKOON_FORMS,
  TANWEEN,
  joinedForms,
  letterForms,
} from '../data/qaida';
import {
  QAIDA_LOG_EVENT,
  getQaidaLog,
  markLessonDone,
  markLetterLearned,
  qaidaCounts,
} from '../services/qaidaLog';

// ─────────────────────────────────────────────────────────────────────────────
// NooraniQaida — letter-by-letter Qaida lessons in the standard sequence
// (single letters → joined forms → harakat → tanween → madd/leen → sukoon
// → shadda). Tapping a letter opens the mouth popup: an SVG side-profile
// showing tongue/lips position for that letter's makhraj, a simple Urdu
// instruction, sound, and an example word. Progress + XP are localStorage
// based (services/qaidaLog.js), same pattern as Namaz/Hifz trackers.
// Audio: bundled recorded clips (public/qaida-audio) via
// services/qaidaAudio.js, device TTS only as fallback. TTS-only was silent
// on Android WebView (no Arabic voice) — never fail silently again.
// ─────────────────────────────────────────────────────────────────────────────


export default function NooraniQaida() {
  const { user, profile, refreshProfile } = useContext(AuthContext);
  const [lessonId, setLessonId] = useState('letters');
  const [selected, setSelected] = useState(null); // letter object for popup
  const [log, setLog] = useState(() => getQaidaLog());
  const [justAwarded, setJustAwarded] = useState(0);
  const [audioStatus, setAudioStatus] = useState('idle'); // idle|playing|error
  const [audioError, setAudioError] = useState('');
  const [playingForm, setPlayingForm] = useState(null); // form id in popup grid
  const speakArabic = useCallback((text) => {
    setAudioStatus('playing');
    playQaidaAudio(text, (status, detail) => { if (status === 'error') setAudioError(detail || ''); setAudioStatus(status === 'error' ? 'error' : status === 'ended' ? 'idle' : 'playing'); });
  }, []);
  const speakForm = useCallback((form) => {
    setPlayingForm(form.id);
    setAudioStatus('playing');
    playQaidaClip(form.clip, (status, detail) => {
      if (status === 'error') setAudioError(detail || '');
      if (status !== 'playing') setPlayingForm(null);
      setAudioStatus(status === 'error' ? 'error' : status === 'ended' ? 'idle' : 'playing');
    });
  }, []);

  useEffect(() => {
    const refresh = () => setLog(getQaidaLog());
    window.addEventListener(QAIDA_LOG_EVENT, refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener(QAIDA_LOG_EVENT, refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const counts = useMemo(() => qaidaCounts(log, QAIDA_TOTAL), [log]);
  const lesson = QAIDA_LESSONS.find((l) => l.id === lessonId);

  const awardXp = useCallback(
    (xp) => {
      if (!xp || !user?.id) return;
      const currentXp = Math.max(
        profile?.xp || 0,
        Number(localStorage.getItem(`userXp_${user.id}`) || 0)
      );
      const newXp = currentXp + xp;
      try {
        localStorage.setItem(`userXp_${user.id}`, newXp.toString());
      } catch {
        /* ignore */
      }
      updateUserProfile(user.id, { xp: newXp })
        .then(() => refreshProfile?.())
        .catch(() => {});
      setJustAwarded(xp);
      setTimeout(() => setJustAwarded(0), 2500);
    },
    [user, profile, refreshProfile]
  );

  const openLetter = (letterObj) => {
    setSelected(letterObj);
    setPlayingForm(null);
    // Parent trust-pack toggle: letter sound autoplay can be turned off in
    // Settings; the Sunno button in the popup always plays on tap.
    if (getQaidaAutoplay()) speakArabic(letterObj.letter);
  };

  const stepLetter = (dir) => {
    if (!selected) return;
    const idx = QAIDA_LETTERS.findIndex((l) => l.letter === selected.letter);
    const next = QAIDA_LETTERS[(idx + dir + QAIDA_LETTERS.length) % QAIDA_LETTERS.length];
    openLetter(next);
  };

  const learnSelected = () => {
    if (!selected) return;
    if (!log.letters[selected.letter]) celebrateStars();
    awardXp(markLetterLearned(selected.letter));
    setLog(getQaidaLog());
  };

  const completeLesson = () => {
    if (!log.lessons[lessonId]) celebrateStars();
    awardXp(markLessonDone(lessonId));
    setLog(getQaidaLog());
  };

  const tileClass =
    'card-surface rounded-3xl min-h-[104px] flex flex-col items-center justify-center gap-1 p-3 btn-press relative';
  const arabicClass = 'text-5xl leading-tight text-palm-800 dark:text-amber-50 font-bold';
  const lessonDone = Boolean(log.lessons[lessonId]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-28">
      <header className="mb-5">
        <div className="flex items-start justify-between gap-4">
          <NoorMascot state="wave" size={92} className="shrink-0" />
          <ProgressRing value={counts.learned} max={QAIDA_TOTAL} size={72} />
        </div>
        <div className="flex items-center gap-2 text-palm-700 dark:text-gold-300 font-black uppercase tracking-wider text-sm">
          <span className="w-9 h-9 rounded-full bg-gold-400/20 border border-gold-400/40 flex items-center justify-center">
            <BookOpenCheck size={18} className="text-gold-600 dark:text-gold-400" />
          </span>
          Noorani Qaida
        </div>
        <h1 className="text-2xl md:text-3xl font-black mt-2 text-slate-800 dark:text-white">
          Ek ek harf seekho, sahi awaaz ke saath
        </h1>
        <p className="text-slate-600 dark:text-slate-300 mt-1">
          Harf par tap karo — awaaz suno aur dekho ke zuban aur hont kahan rakhne hain.
        </p>
        <div className="mt-4">
          <div className="flex justify-between text-sm font-bold text-palm-700 dark:text-palm-200 mb-1">
            <span>{counts.learned} of {QAIDA_TOTAL} haroof seekh liye</span>
            <span>{counts.lessonsDone} of {QAIDA_LESSONS.length} sabq mukammal</span>
          </div>
          <div className="w-full bg-palm-600/10 dark:bg-white/10 h-4 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-palm-500 to-palm-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${(counts.learned / QAIDA_TOTAL) * 100}%` }}
            />
          </div>
        </div>
        {justAwarded > 0 && (
          <p className="mt-3 inline-block bg-gold-100 dark:bg-gold-400/15 text-gold-700 dark:text-gold-300 font-black px-4 py-1.5 rounded-full border border-gold-400/40">
            +{justAwarded} XP mil gaye
          </p>
        )}
      </header>

      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
        Misaal alfaaz asal qari ki tilawat hain (Quran.com). Haroof ke naam asal insani awaaz hain
        (Lingua Libre / Wikimedia Commons — AlNatiq, Zinou2go, Rashed Aljahdali; CC0/CC BY/CC BY-SA).
        Zabar, zer, pesh aur tanween ki awaaz Telkom University ke Marked Hijaiyah dataset se hai (CC0).
      </p>

      {/* Lesson tabs */}
      <nav aria-label="Qaida sabq" className="flex gap-2 overflow-x-auto pb-2 mb-4 -mx-4 px-4">
        {QAIDA_LESSONS.map((l) => (
          <button
            key={l.id}
            onClick={() => setLessonId(l.id)}
            aria-pressed={lessonId === l.id}
            className={`shrink-0 min-h-[48px] px-4 py-2 rounded-full font-bold text-sm border btn-press ${
              lessonId === l.id
                ? 'bg-gradient-to-r from-palm-600 to-palm-500 text-white border-transparent shadow-palm-glow'
                : 'bg-white/70 dark:bg-white/5 text-palm-800 dark:text-palm-100 border-palm-600/20 dark:border-palm-400/30'
            }`}
          >
            {l.number}. {l.title}
            {log.lessons[l.id] ? ' ✓' : ''}
          </button>
        ))}
      </nav>

      <section aria-label={lesson.title}>
        <h2 className="text-lg font-black text-slate-800 dark:text-white">{lesson.title}</h2>
        <p className="text-slate-600 dark:text-slate-300 mb-4">{lesson.subtitle}</p>

        {lessonId === 'letters' && (
          <div dir="rtl"><Stagger itemClassName="h-full" className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {QAIDA_LETTERS.map((l) => (
              <button key={l.letter} onClick={() => openLetter(l)} className={tileClass} aria-label={`${l.name} seekho`}>
                {log.letters[l.letter] && (
                  <span className="absolute top-2 left-2 w-6 h-6 rounded-full bg-palm-600 text-white flex items-center justify-center">
                    <Check size={14} />
                  </span>
                )}
                <span className={arabicClass} lang="ar">{l.letter}</span>
                <span dir="ltr" className="text-sm font-bold text-slate-600 dark:text-slate-300">{l.name}</span>
              </button>
            ))}
          </Stagger></div>
        )}

        {lessonId === 'joined' && (
          <div className="space-y-3">
            <p className="text-slate-600 dark:text-slate-300">
              Harf lafz ke shuru, darmiyaan aur aakhir mein alag shakl leta hai. Har shakl par tap kar ke naam suno.
            </p>
            <div dir="rtl" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {QAIDA_LETTERS.map((l) => {
                const forms = joinedForms(l.letter);
                return (
                  <div key={l.letter} className="card-surface rounded-3xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-3xl font-bold text-palm-800 dark:text-amber-50" lang="ar">{l.letter}</span>
                      <span dir="ltr" className="text-sm font-bold text-slate-600 dark:text-slate-300">{l.name}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      {[
                        ['Shuru', forms.initial],
                        ['Darmiyaan', forms.medial],
                        ['Aakhir', forms.final],
                      ].map(([label, form]) => (
                        <button
                          key={label}
                          onClick={() => speakArabic(l.letter)}
                          className="rounded-2xl bg-palm-600/5 dark:bg-white/5 border border-palm-600/10 dark:border-palm-400/20 py-2 btn-press"
                          aria-label={`${l.name} ki ${label} wali shakl`}
                        >
                          <span className="block text-3xl text-palm-800 dark:text-amber-50" lang="ar">{form}</span>
                          <span dir="ltr" className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-1">{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {(lessonId === 'harakat' || lessonId === 'tanween') && (
          <div className="space-y-5">
            {(lessonId === 'harakat' ? HARAKAT : TANWEEN).map((mark) => (
              <div key={mark.id}>
                <h3 className="font-black text-palm-800 dark:text-palm-100">{mark.name}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">{mark.note}</p>
                <div dir="rtl" className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {PRACTICE_LETTERS.map((letter) => {
                    const form = letter + mark.mark;
                    return (
                      <button
                        key={form}
                        onClick={() => speakArabic(form)}
                        className="card-surface rounded-2xl min-h-[76px] flex items-center justify-center btn-press"
                        aria-label={`${form} suno`}
                      >
                        <span className="text-4xl text-palm-800 dark:text-amber-50 font-bold" lang="ar">{form}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {lessonId === 'madd' && (
          <div className="space-y-5">
            {MADD_SETS.map((set) => (
              <div key={set.id}>
                <h3 className="font-black text-palm-800 dark:text-palm-100">{set.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">{set.note}</p>
                <div dir="rtl" className="grid grid-cols-4 gap-2">
                  {set.forms.map((form) => (
                    <button
                      key={form}
                      onClick={() => speakArabic(form)}
                      className="card-surface rounded-2xl min-h-[76px] flex items-center justify-center btn-press"
                      aria-label={`${form} suno`}
                    >
                      <span className="text-4xl text-palm-800 dark:text-amber-50 font-bold" lang="ar">{form}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {(lessonId === 'sukoon' || lessonId === 'shadda') && (
          <div>
            <p className="text-slate-600 dark:text-slate-300 mb-3">
              {lessonId === 'sukoon'
                ? 'Sukoon wala harf ruk kar pehle harf se jurr jata hai — ek hi awaaz: "ab", "am", "an".'
                : 'Shadda wala harf do dafa parha jata hai — pehle ruka hua, phir awaaz ke saath. Noon aur Meem par ghunna bhi hota hai.'}
            </p>
            <div dir="rtl" className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {(lessonId === 'sukoon' ? SUKOON_FORMS : SHADDA_FORMS).map((form) => (
                <button
                  key={form}
                  onClick={() => speakArabic(form)}
                  className="card-surface rounded-2xl min-h-[84px] flex items-center justify-center btn-press"
                  aria-label={`${form} suno`}
                >
                  <span className="text-4xl text-palm-800 dark:text-amber-50 font-bold" lang="ar">{form}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {lessonId !== 'letters' && (
          <button
            onClick={completeLesson}
            disabled={lessonDone}
            className={`mt-6 inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full font-bold text-sm btn-press ${
              lessonDone
                ? 'bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 border border-palm-600/20'
                : 'bg-gradient-to-r from-palm-600 to-palm-500 text-white shadow-palm-glow'
            }`}
          >
            <Check size={16} /> {lessonDone ? 'Ye sabq mukammal hai' : 'Sabq mukammal kar liya'}
          </button>
        )}
      </section>

      {/* Mouth popup */}
      {selected && (
        <div
          className="fixed inset-0 z-[9999] bg-black/70 flex items-end sm:items-center justify-center p-3"
          role="dialog"
          aria-modal="true"
          aria-label={`${selected.name} — munh ki position`}
          onClick={() => setSelected(null)}
        >
          <div
            className="card-surface rounded-[2rem] w-full max-w-md max-h-[92vh] overflow-y-auto p-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelected(null)}
              aria-label="Band karo"
              className="absolute top-4 right-4 w-11 h-11 rounded-full bg-palm-600/10 dark:bg-white/10 flex items-center justify-center btn-press"
            >
              <X size={20} />
            </button>

            <div className="text-center">
              <span className="text-7xl leading-tight text-palm-800 dark:text-amber-50 font-bold" lang="ar">
                {selected.letter}
              </span>
              <p className="font-black text-lg text-slate-800 dark:text-white mt-1">
                {selected.name} <span className="text-slate-500 dark:text-slate-400 font-bold">({selected.translit})</span>
              </p>
              <p className="text-sm font-bold text-gold-700 dark:text-gold-300">
                {MAKHRAJ_GROUPS[selected.makhraj].label}
              </p>
            </div>

            <div className="mt-3 rounded-3xl bg-amber-50 dark:bg-emerald-950/60 border border-gold-400/30 p-2">
              <MouthDiagram makhraj={selected.makhraj} letter={selected.letter} />
            </div>
            <p className="text-center text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">
              Sunehri nishaan wali jagah se awaaz nikalti hai — {MAKHRAJ_GROUPS[selected.makhraj].zone}
            </p>

            <p className="mt-3 text-base font-medium text-slate-700 dark:text-slate-200 bg-palm-600/5 dark:bg-white/5 border border-palm-600/10 dark:border-palm-400/20 rounded-2xl px-4 py-3">
              {selected.instruction || MAKHRAJ_GROUPS[selected.makhraj].instruction}
            </p>

            <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-palm-600/10 dark:border-palm-400/20 px-4 py-3">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Misaal</p>
                <p className="font-bold text-slate-700 dark:text-slate-200">
                  {selected.exampleTranslit} — {selected.exampleMeaning}
                </p>
              </div>
              <span className="text-4xl text-palm-800 dark:text-amber-50 font-bold" lang="ar">{selected.example}</span>
            </div>

            {/* Har tarah se parho — zabar/zer/pesh/tanween/madd/sukoon/shadda */}
            <div className="mt-4">
              <p className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Har tarah se parho — har shakl par tap karo
              </p>
              <div dir="rtl" className="grid grid-cols-3 gap-2">
                {letterForms(selected).map((form) => (
                  <button
                    key={form.id}
                    onClick={() => speakForm(form)}
                    aria-label={`${form.label}, ${form.sound}, suno`}
                    aria-pressed={playingForm === form.id}
                    className={`rounded-2xl min-h-[84px] flex flex-col items-center justify-center gap-0.5 px-1 py-2 btn-press border ${
                      playingForm === form.id
                        ? 'bg-gold-400/25 border-gold-400 ring-2 ring-gold-400'
                        : 'bg-palm-600/5 dark:bg-white/5 border-palm-600/10 dark:border-palm-400/20'
                    }`}
                  >
                    <span className={`text-4xl leading-tight text-palm-800 dark:text-amber-50 font-bold ${playingForm === form.id ? 'animate-pulse' : ''}`} lang="ar">
                      {form.glyph}
                    </span>
                    <span dir="ltr" className="text-[11px] font-bold text-slate-600 dark:text-slate-300 text-center leading-tight">
                      {form.label.replace(/^\S+ /, '')} · {form.sound}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                onClick={() => speakArabic(`${selected.letter} ${selected.example}`)}
                className="inline-flex items-center justify-center gap-2 min-h-[52px] px-4 rounded-full bg-gold-400 text-emerald-950 font-black btn-press"
              >
                <Volume2 size={18} className={audioStatus === 'playing' ? 'animate-pulse' : ''} /> {audioStatus === 'playing' ? 'Sun rahe ho…' : 'Awaaz suno'}
              </button>
              <button
                onClick={learnSelected}
                disabled={Boolean(log.letters[selected.letter])}
                className={`inline-flex items-center justify-center gap-2 min-h-[52px] px-4 rounded-full font-black btn-press ${
                  log.letters[selected.letter]
                    ? 'bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 border border-palm-600/20'
                    : 'bg-gradient-to-r from-palm-600 to-palm-500 text-white shadow-palm-glow'
                }`}
              >
                <Check size={18} /> {log.letters[selected.letter] ? 'Seekh liya' : 'Seekh liya!'}
              </button>
            </div>

            {audioStatus === 'error' && (
              <p role="alert" className="mt-3 text-center text-sm font-bold text-red-600 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-2xl px-4 py-2">
                Awaaz nahi chal saki — phone ki awaaz (volume) check karo aur dobara tap karo.{audioError ? ` (${audioError})` : ''}
              </p>
            )}
            <div className="mt-3 flex items-center justify-between">
              <button onClick={() => stepLetter(-1)} className="inline-flex items-center gap-1 min-h-[48px] px-4 rounded-full font-bold text-palm-700 dark:text-palm-200 btn-press" aria-label="Pichla harf">
                <ChevronLeft size={18} /> Pichla
              </button>
              <button onClick={() => stepLetter(1)} className="inline-flex items-center gap-1 min-h-[48px] px-4 rounded-full font-bold text-palm-700 dark:text-palm-200 btn-press" aria-label="Agla harf">
                Agla <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
