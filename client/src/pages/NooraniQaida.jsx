import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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

  const tabsRef = useRef(null);
  const scrollTabs = () => {
    const el = tabsRef.current;
    if (!el) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    el.scrollBy({ left: atEnd ? -el.scrollWidth : 320, behavior: 'smooth' });
  };
  // w-full: the Stagger wrapper is the grid item, so without it each card
  // shrank to its glyph width and the row looked uneven.
  const tileClass =
    'w-full rounded-[1rem] h-[116px] sm:h-[124px] flex flex-col items-center justify-center gap-0.5 px-2 py-2 btn-press relative bg-[var(--card)] border-2 border-[var(--border)] shadow-[0_3px_0_var(--border)]';
  const arabicClass = 'font-quran text-[50px] sm:text-[54px] leading-[1.35] text-[var(--ink)] font-bold';
  const lessonDone = Boolean(log.lessons[lessonId]);

  return (
    <div className="surface-paper-plain min-h-screen px-4 py-3 sm:py-4 pb-28 sm:pb-10"><div className="mx-auto max-w-5xl">
      <header className="mb-3">
        {/* Lantern beside the title, speaking from a bubble — not floating above it. */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <NoorMascot state="wave" size={62} className="shrink-0" />
          <div className="relative flex-1 min-w-0 rounded-2xl bg-[var(--card)] border-2 border-[var(--border)] px-3.5 py-2 sm:px-4">
            <span aria-hidden="true" className="absolute -left-[9px] top-1/2 -translate-y-1/2 rotate-45 w-4 h-4 bg-[var(--card)] border-l-2 border-b-2 border-[var(--border)]" />
            <p className="font-hand text-[19px] leading-none text-[var(--red)]">qaida ka safha ~</p>
            <h1 className="font-paper text-[20px] sm:text-[27px] font-black leading-tight text-[var(--ink)]">
              Noorani Qaida — <span className="text-[var(--green)]">ek ek harf</span>
            </h1>
            <p className="text-[13px] sm:text-[15px] font-bold leading-snug text-[var(--ink-2)]">
              Harf par tap karo — awaaz suno aur dekho ke zuban aur hont kahan rakhne hain.
            </p>
          </div>
        </div>
        <div className="mt-3">
          <div className="flex justify-between gap-3 text-[13px] sm:text-sm font-extrabold text-[var(--ink)] mb-1">
            <span>{counts.learned}/{QAIDA_TOTAL} haroof seekh liye</span>
            <span>{counts.lessonsDone}/{QAIDA_LESSONS.length} sabq mukammal</span>
          </div>
          <div
            className="w-full h-3.5 rounded-full overflow-hidden bg-[var(--border)] border border-[var(--border)]"
            role="progressbar"
            aria-valuenow={counts.learned}
            aria-valuemin={0}
            aria-valuemax={QAIDA_TOTAL}
            aria-label="Haroof seekhne ki progress"
          >
            <div
              className="bg-[var(--green)] h-full rounded-full transition-all duration-500"
              style={{ width: `${(counts.learned / QAIDA_TOTAL) * 100}%` }}
            />
          </div>
        </div>
        {justAwarded > 0 && (
          <p className="mt-2.5 inline-block bg-[var(--gold)] text-[var(--ink)] font-black px-4 py-1.5 rounded-full border-2 border-[var(--border)]">
            +{justAwarded} XP mil gaye
          </p>
        )}
      </header>


      {/* Lesson tabs: scrollbar hidden, next tab peeks in, arrow scrolls on desktop */}
      <div className="flex items-center mb-3">
        <nav
          ref={tabsRef}
          aria-label="Qaida sabq"
          className="flex flex-1 min-w-0 gap-2 overflow-x-auto hide-scrollbar scroll-smooth -mx-4 px-4 sm:mx-0 sm:px-0 py-1"
        >
          {QAIDA_LESSONS.map((l) => (
            <button
              key={l.id}
              onClick={() => setLessonId(l.id)}
              aria-pressed={lessonId === l.id}
              className={`shrink-0 min-h-[44px] px-3.5 py-2 rounded-full font-extrabold text-sm border-2 btn-press ${
                lessonId === l.id
                  ? 'bg-[var(--green)] text-white border-[var(--green)]'
                  : 'bg-[var(--cream)] text-[var(--ink)] border-[var(--border)]'
              }`}
            >
              {l.number}. {l.title}
              {log.lessons[l.id] ? ' ✓' : ''}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={scrollTabs}
          aria-label="Aur sabq dekho"
          className="hidden sm:flex shrink-0 ml-2 w-10 h-10 rounded-full bg-[var(--gold)] text-[var(--ink)] border-2 border-[var(--border)] items-center justify-center btn-press"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <section aria-label={lesson.title}>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 mb-2.5">
          <h2 className="text-base sm:text-lg font-black text-[var(--ink)]">{lesson.title}</h2>
          <p className="text-sm font-semibold text-[var(--ink-2)]">{lesson.subtitle}</p>
        </div>

        {lessonId === 'letters' && (
          <div dir="rtl"><Stagger itemClassName="h-full" className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
            {QAIDA_LETTERS.map((l) => (
              <button key={l.letter} onClick={() => openLetter(l)} className={tileClass} aria-label={`${l.name} seekho`}>
                {log.letters[l.letter] && (
                  <span className="absolute top-2 left-2 w-6 h-6 rounded-full bg-[var(--green)] text-white flex items-center justify-center">
                    <Check size={14} />
                  </span>
                )}
                <span className={arabicClass} lang="ar">{l.letter}</span>
                <span dir="ltr" className="text-base sm:text-lg font-extrabold leading-tight text-[var(--ink)]">{l.name}</span>
              </button>
            ))}
          </Stagger></div>
        )}

        {lessonId === 'joined' && (
          <div className="space-y-3">
            <p className="text-[var(--ink-2)]">
              Harf lafz ke shuru, darmiyaan aur aakhir mein alag shakl leta hai. Har shakl par tap kar ke naam suno.
            </p>
            <div dir="rtl" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {QAIDA_LETTERS.map((l) => {
                const forms = joinedForms(l.letter);
                return (
                  <div key={l.letter} className="rounded-3xl p-4 bg-[var(--card)] border-2 border-[var(--border)]">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-3xl font-bold text-[var(--ink)]" lang="ar">{l.letter}</span>
                      <span dir="ltr" className="text-base font-extrabold text-[var(--ink)]">{l.name}</span>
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
                          className="rounded-2xl bg-[var(--cream)] border-2 border-[var(--border)] py-2 btn-press"
                          aria-label={`${l.name} ki ${label} wali shakl`}
                        >
                          <span className="block text-3xl text-[var(--ink)]" lang="ar">{form}</span>
                          <span dir="ltr" className="block text-xs font-bold text-[var(--ink-2)] mt-1">{label}</span>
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
                <h3 className="font-black text-[var(--ink)]">{mark.name}</h3>
                <p className="text-sm text-[var(--ink-2)] mb-2">{mark.note}</p>
                <div dir="rtl" className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {PRACTICE_LETTERS.map((letter) => {
                    const form = letter + mark.mark;
                    return (
                      <button
                        key={form}
                        onClick={() => speakArabic(form)}
                        className="rounded-2xl min-h-[76px] flex items-center justify-center btn-press bg-[var(--card)] border-2 border-[var(--border)]"
                        aria-label={`${form} suno`}
                      >
                        <span className="text-4xl text-[var(--ink)] font-bold" lang="ar">{form}</span>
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
                <h3 className="font-black text-[var(--ink)]">{set.title}</h3>
                <p className="text-sm text-[var(--ink-2)] mb-2">{set.note}</p>
                <div dir="rtl" className="grid grid-cols-4 gap-2">
                  {set.forms.map((form) => (
                    <button
                      key={form}
                      onClick={() => speakArabic(form)}
                      className="rounded-2xl min-h-[76px] flex items-center justify-center btn-press bg-[var(--card)] border-2 border-[var(--border)]"
                      aria-label={`${form} suno`}
                    >
                      <span className="text-4xl text-[var(--ink)] font-bold" lang="ar">{form}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {(lessonId === 'sukoon' || lessonId === 'shadda') && (
          <div>
            <p className="text-[var(--ink-2)] mb-3">
              {lessonId === 'sukoon'
                ? 'Sukoon wala harf ruk kar pehle harf se jurr jata hai — ek hi awaaz: "ab", "am", "an".'
                : 'Shadda wala harf do dafa parha jata hai — pehle ruka hua, phir awaaz ke saath. Noon aur Meem par ghunna bhi hota hai.'}
            </p>
            <div dir="rtl" className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {(lessonId === 'sukoon' ? SUKOON_FORMS : SHADDA_FORMS).map((form) => (
                <button
                  key={form}
                  onClick={() => speakArabic(form)}
                  className="rounded-2xl min-h-[84px] flex items-center justify-center btn-press bg-[var(--card)] border-2 border-[var(--border)]"
                  aria-label={`${form} suno`}
                >
                  <span className="text-4xl text-[var(--ink)] font-bold" lang="ar">{form}</span>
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
                ? 'bg-[var(--cream)] text-[var(--ink)] border-2 border-[var(--border)]'
                : 'bg-[var(--green)] text-white border-2 border-[var(--green)]'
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
            className="bg-[var(--card)] border-2 border-[var(--border)] rounded-[2rem] w-full max-w-md max-h-[92vh] overflow-y-auto p-5 relative text-[var(--ink)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelected(null)}
              aria-label="Band karo"
              className="absolute top-4 right-4 w-11 h-11 rounded-full bg-[var(--cream)] text-[var(--ink)] border-2 border-[var(--border)] flex items-center justify-center btn-press"
            >
              <X size={20} />
            </button>

            <div className="text-center">
              <span className="text-7xl leading-tight text-[var(--ink)] font-bold" lang="ar">
                {selected.letter}
              </span>
              <p className="font-black text-lg text-[var(--ink)] mt-1">
                {selected.name} <span className="text-[var(--ink-2)] font-bold">({selected.translit})</span>
              </p>
              <p className="text-sm font-extrabold text-[var(--red)]">
                {MAKHRAJ_GROUPS[selected.makhraj].label}
              </p>
            </div>

            <div className="mt-3 rounded-3xl bg-[var(--cream)] border-2 border-[var(--border)] p-2">
              <MouthDiagram makhraj={selected.makhraj} letter={selected.letter} />
            </div>
            <p className="text-center text-xs font-bold text-[var(--ink-2)] mt-1">
              Sunehri nishaan wali jagah se awaaz nikalti hai — {MAKHRAJ_GROUPS[selected.makhraj].zone}
            </p>

            <p className="mt-3 text-base font-medium text-[var(--ink)] bg-[var(--cream)] border-2 border-[var(--border)] rounded-2xl px-4 py-3">
              {selected.instruction || MAKHRAJ_GROUPS[selected.makhraj].instruction}
            </p>

            <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-[var(--cream)] border-2 border-[var(--border)] px-4 py-3">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-[var(--ink-2)]">Misaal</p>
                <p className="font-bold text-[var(--ink)]">
                  {selected.exampleTranslit} — {selected.exampleMeaning}
                </p>
              </div>
              <span className="text-4xl text-[var(--ink)] font-bold" lang="ar">{selected.example}</span>
            </div>

            {/* Har tarah se parho — zabar/zer/pesh/tanween/madd/sukoon/shadda */}
            <div className="mt-4">
              <p className="text-xs font-black uppercase tracking-wider text-[var(--ink-2)] mb-2">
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
                        ? 'bg-[var(--gold)] text-[var(--ink)] border-[var(--gold)] ring-2 ring-[var(--border)]'
                        : 'bg-[var(--cream)] border-[var(--border)]'
                    }`}
                  >
                    <span className={`text-4xl leading-tight text-[var(--ink)] font-bold ${playingForm === form.id ? '' : ''}`} lang="ar">
                      {form.glyph}
                    </span>
                    <span dir="ltr" className="text-[11px] font-bold text-[var(--ink-2)] text-center leading-tight">
                      {form.label.replace(/^\S+ /, '')} · {form.sound}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                onClick={() => speakArabic(`${selected.letter} ${selected.example}`)}
                className="inline-flex items-center justify-center gap-2 min-h-[52px] px-4 rounded-full bg-[var(--gold)] text-[var(--ink)] border-2 border-[var(--gold)] font-black btn-press"
              >
                <Volume2 size={18} className={audioStatus === 'playing' ? '' : ''} /> {audioStatus === 'playing' ? 'Sun rahe ho…' : 'Awaaz suno'}
              </button>
              <button
                onClick={learnSelected}
                disabled={Boolean(log.letters[selected.letter])}
                className={`inline-flex items-center justify-center gap-2 min-h-[52px] px-4 rounded-full font-black btn-press ${
                  log.letters[selected.letter]
                    ? 'bg-[var(--cream)] text-[var(--ink)] border-2 border-[var(--border)]'
                    : 'bg-[var(--green)] text-white border-2 border-[var(--green)]'
                }`}
              >
                <Check size={18} /> {log.letters[selected.letter] ? 'Seekh liya' : 'Seekh liya!'}
              </button>
            </div>

            {audioStatus === 'error' && (
              <p role="alert" className="mt-3 text-center text-sm font-bold text-[var(--red)] bg-[var(--cream)] border-2 border-[var(--red)] rounded-2xl px-4 py-2">
                Awaaz nahi chal saki — phone ki awaaz (volume) check karo aur dobara tap karo.{audioError ? ` (${audioError})` : ''}
              </p>
            )}
            <div className="mt-3 flex items-center justify-between">
              <button onClick={() => stepLetter(-1)} className="inline-flex items-center gap-1 min-h-[48px] px-4 rounded-full font-extrabold text-[var(--green)] btn-press" aria-label="Pichla harf">
                <ChevronLeft size={18} /> Pichla
              </button>
              <button onClick={() => stepLetter(1)} className="inline-flex items-center gap-1 min-h-[48px] px-4 rounded-full font-extrabold text-[var(--green)] btn-press" aria-label="Agla harf">
                Agla <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
      <p className="mt-8 border-t-2 border-dotted border-[var(--border)] pt-3 text-[13px] font-semibold text-[var(--ink-2)]">
        Misaal alfaaz asal qari ki tilawat hain (Quran.com). Haroof ke naam asal insani awaaz hain
        (Lingua Libre / Wikimedia Commons — AlNatiq, Zinou2go, Rashed Aljahdali; CC0/CC BY/CC BY-SA).
        Zabar, zer, pesh aur tanween ki awaaz Telkom University ke Marked Hijaiyah dataset se hai (CC0).
      </p>
     </div>
    </div>
  );
}
