import { useState, useEffect, useRef, Fragment } from 'react';
import API_BASE from '../services/api';
import { fetchJsonCached } from '../services/offlineCache';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Info, DownloadCloud, CheckCircle2, Bookmark } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import AudioPlayer from '../components/AudioPlayer';
import PracticeRecitation from '../components/Quran/PracticeRecitation';
import WordMeaningSheet from '../components/Quran/WordMeaningSheet';
import { colorizeTajweed, splitAyahWords, firstArabicLetter, TAJWEED_KID_LEGEND } from '../utils/tajweedColors';
import { fetchSurahWords, getWordInfo } from '../services/wordByWord';
import { getAyahBookmarks, toggleAyahBookmark, AYAH_BOOKMARKS_EVENT } from '../services/ayahBookmarks';
import { safeParseArray } from '../utils/safeStorage.js';
import NoorMascot from '../components/NoorMascot';

// Helper to convert Al Quran Cloud's custom bracket syntax to HTML spans
const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const parseTajweed = (text) => {
  if (!text) return "";
  text = escapeHtml(text);
  let parsedText = text.replace(/\[([^[\]]+)\[([^\]]+)\]/g, (match, rule, content) => {
    let className = "";
    if (rule.startsWith('n') || rule.startsWith('p') || rule.startsWith('m') || rule.startsWith('o')) {
      className = "madd";
    } else if (rule.startsWith('q')) {
      className = "qalaqah";
    } else if (rule.startsWith('c')) {
      className = "ghunnah";
    } else if (rule.startsWith('s')) {
      className = "ikhafa";
    } else if (rule.startsWith('f')) {
      className = "idgham_wo_ghunnah";
    } else if (rule.startsWith('a')) {
      className = "idgham_ghunnah";
    } else if (rule.startsWith('i')) {
      className = "iqlab";
    } else if (rule.startsWith('l')) {
      className = "lam_shamsiyyah";
    } else if (rule.startsWith('h')) {
      className = "hamzat_wasl";
    }
    if (!className) return content;
    return `<span class="tajweed ${className}">${content}</span>`;
  });

  parsedText = parsedText.replace(/([\u06D6-\u06DC])/g, (match) => {
    let title = "";
    let className = "";
    if (match === '\u06D8') {
      title = "مـ - Compulsory Stop (Waqf e Lazim)";
      className = "waqf-lazim";
    } else if (match === '\u06DA') {
      title = "ج - Permissible Stop (Waqf e Jaaiz)";
      className = "waqf-jaaiz";
    } else if (match === '\u06D9') {
      title = "لا - No need of stopping (Laa)";
      className = "waqf-laa";
    } else if (match === '\u06D6') {
      title = "صلي - Preference for continuation (Al-Wasl Awlaa)";
      className = "waqf-wasl";
    } else if (match === '\u06D7') {
      title = "قلى - Preference for stopping (Al-Waqf Awlaa)";
      className = "waqf-qif";
    } else if (match === '\u06DB') {
      title = "∴ - Embracing Stop (Mu'anaqah)";
      className = "waqf-muanaqah";
    } else if (match === '\u06DC') {
      title = "س - Silence Symbol (Saktah)";
      className = "waqf-saktah";
    }
    return `<span class="waqf-symbol ${className}" title="${title}">${match}</span>`;
  });

  return parsedText;
};

export default function SurahDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [surah, setSurah] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showLegend, setShowLegend] = useState(false);
  const [legendTab, setLegendTab] = useState('tajweed');
  
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloaded, setIsDownloaded] = useState(false);
  const [masteredAyahs, setMasteredAyahs] = useState([]);

  // Hide & Recite state, per ayah number: { [ayahNumber]: { hidden, peeking } }
  const [hideState, setHideState] = useState({});
  const peekTimersRef = useRef({});

  // Phase 6 — Recite & Reveal state, per ayah number:
  // { [ayahNumber]: { active, revealed } } — PracticeRecitation advances
  // `revealed` live while the child recites; words before it render clear.
  const [revealState, setRevealState] = useState({});

  const handleToggleReveal = (ayahNumber, enabled) => {
    setRevealState(prev => ({
      ...prev,
      [ayahNumber]: { active: enabled, revealed: 0 }
    }));
  };

  const handleRevealProgress = (ayahNumber, revealed) => {
    setRevealState(prev => {
      const cur = prev[ayahNumber];
      if (!cur?.active || (cur.revealed || 0) === revealed) return prev;
      return { ...prev, [ayahNumber]: { ...cur, revealed } };
    });
  };

  // ── Phase 4 (Furqan-inspired): Tajweed ke rang, Lafz dabao, Ayah Bookmarks ──
  const [searchParams] = useSearchParams();
  const [tajweedOn, setTajweedOn] = useState(false);
  const [wordMode, setWordMode] = useState(false);
  const [surahWords, setSurahWords] = useState(null); // { [ayahNumber]: [{text, transliteration, meaning}] }
  const wordsRequestedRef = useRef(false);
  const [selectedWord, setSelectedWord] = useState(null); // { word, info }
  const [ayahBookmarkKeys, setAyahBookmarkKeys] = useState([]); // ["surah:ayah", …]
  const [highlightAyah, setHighlightAyah] = useState(null);

  const handleToggleHide = (ayahNumber, enabled) => {
    setHideState(prev => ({
      ...prev,
      [ayahNumber]: { hidden: enabled, peeking: false }
    }));
  };

  const handlePeek = (ayahNumber) => {
    setHideState(prev => ({
      ...prev,
      [ayahNumber]: { hidden: true, peeking: true }
    }));
    if (peekTimersRef.current[ayahNumber]) {
      clearTimeout(peekTimersRef.current[ayahNumber]);
    }
    // Reveal for 3 seconds, then hide again
    peekTimersRef.current[ayahNumber] = setTimeout(() => {
      setHideState(prev => ({
        ...prev,
        [ayahNumber]: { hidden: true, peeking: false }
      }));
    }, 3000);
  };

  useEffect(() => {
    const loadMastered = () => {
      const key = user?.id ? `masteredAyahs_${user.id}` : 'masteredAyahs_guest';
      const data = safeParseArray(key);
      setMasteredAyahs(data);
    };

    loadMastered();
    window.addEventListener('quranProgressUpdated', loadMastered);
    window.addEventListener('storage', loadMastered);
    return () => {
      window.removeEventListener('quranProgressUpdated', loadMastered);
      window.removeEventListener('storage', loadMastered);
    };
  }, [user]);

  // Load ayah bookmarks (localStorage, same pattern as story bookmarks)
  useEffect(() => {
    const loadBookmarks = () => {
      setAyahBookmarkKeys(getAyahBookmarks().map(b => `${b.surahNumber}:${b.ayahNumber}`));
    };
    loadBookmarks();
    window.addEventListener(AYAH_BOOKMARKS_EVENT, loadBookmarks);
    window.addEventListener('storage', loadBookmarks);
    return () => {
      window.removeEventListener(AYAH_BOOKMARKS_EVENT, loadBookmarks);
      window.removeEventListener('storage', loadBookmarks);
    };
  }, []);

  // Lazily fetch Quran.com word-by-word data the first time Lafz dabao opens.
  useEffect(() => {
    if (wordMode && !wordsRequestedRef.current) {
      wordsRequestedRef.current = true;
      fetchSurahWords(id).then(data => setSurahWords(data || {}));
    }
  }, [wordMode, id]);

  // Deep-link support: /quran/:id?ayah=N scrolls to and highlights that ayah
  // (used by Ayah Bookmarks and the Daily Ayah card).
  useEffect(() => {
    const target = parseInt(searchParams.get('ayah') || '', 10);
    if (!surah || !target) return;
    const scrollTimer = setTimeout(() => {
      document.getElementById(`ayah-${target}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightAyah(target);
      setTimeout(() => setHighlightAyah(null), 3000);
    }, 350);
    return () => clearTimeout(scrollTimer);
  }, [surah, searchParams]);

  const handleToggleAyahBookmark = (ayah) => {
    toggleAyahBookmark({
      surahNumber: surah.number,
      surahName: surah.name,
      englishName: surah.englishName,
      ayahNumber: ayah.numberInSurah,
      text: ayah.text,
    });
  };

  // Words of an ayah aligned with the displayed text, or null when the
  // Quran.com word list doesn't line up with the ayah's tokens (then tapping
  // falls back to the local Word Bank / "coming soon" message).
  const alignedWordsFor = (ayah) => {
    const words = surahWords?.[ayah.numberInSurah];
    if (!words || words.length === 0) return null;
    const wordTokens = splitAyahWords(ayah.text).filter(t => !t.isMarker);
    return wordTokens.length === words.length ? words : null;
  };

  const handleWordTap = (displayWord, quranWord) => {
    setSelectedWord({ word: displayWord, info: getWordInfo(displayWord, quranWord) });
  };

  useEffect(() => {
    fetchJsonCached(`${API_BASE}/api/quran/surah/${id}`)
      .then(({ data }) => {
        setSurah(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load surah:", err);
        setLoading(false);
      });
      
    if ('caches' in window) {
      caches.open('quran-data').then(cache => {
        cache.match(`${API_BASE}/api/quran/surah/${id}`).then(response => {
          if (response) setIsDownloaded(true);
        });
      });
    }
  }, [id]);

  const handleDownload = async () => {
    if (!surah || isDownloading) return;
    try {
      setIsDownloading(true);
      setDownloadProgress(0);
      
      const totalAyahs = surah.ayahs.length;
      let completed = 0;

      // Ensure JSON data is cached (usually Workbox NetworkFirst does this, but we explicitly cache it to be safe)
      if ('caches' in window) {
        const dataCache = await caches.open('quran-data');
        await dataCache.add(`${API_BASE}/api/quran/surah/${id}`);
      }

      // Download all audio files in parallel batches (e.g. 5 at a time) to avoid browser limitations
      const audioUrls = surah.ayahs.map(a => `${API_BASE}/api/quran/audio?url=${encodeURIComponent(a.audio)}`);
      
      const batchSize = 5;
      for (let i = 0; i < audioUrls.length; i += batchSize) {
        const batch = audioUrls.slice(i, i + batchSize);
        await Promise.all(batch.map(async (url) => {
          try {
            // Making a normal fetch request allows Workbox CacheFirst runtime rule to intercept and cache it
            // We no longer need no-cors because the proxy adds CORS headers
            await fetch(url);
          } catch (e) {
            console.error("Failed to fetch audio for cache", url, e);
          }
          completed++;
          setDownloadProgress(Math.round((completed / totalAyahs) * 100));
        }));
      }

      setIsDownloaded(true);
    } catch (err) {
      console.error("Download failed", err);
    } finally {
      setIsDownloading(false);
      setTimeout(() => setDownloadProgress(0), 2000);
    }
  };

  // Phase 6 — Recite & Reveal rendering: words before the reveal pointer are
  // clear with a soft green highlight; the rest stay blurred until recited.
  const renderRevealText = (ayah, revealed) => {
    const words = ayah.text.split(/\s+/).filter(Boolean);
    return words.map((word, i) => (
      <span
        key={i}
        className={
          i < revealed
            ? 'bg-emerald-500/15 text-[#047857] rounded-lg px-1 transition-all duration-500'
            : ' select-none transition-all duration-500'
        }
      >
        {word}{' '}
      </span>
    ));
  };

  // Renders the inside of the ayah text area for the active Phase 4 modes.
  const renderAyahText = (ayah) => {
    if (wordMode) {
      const tokens = splitAyahWords(ayah.text);
      const aligned = alignedWordsFor(ayah);
      let wordIndex = 0;
      return tokens.map((tok, i) => {
        if (tok.isMarker) {
          return (
            <Fragment key={i}>
              <span>{tok.text}</span>{' '}
            </Fragment>
          );
        }
        const quranWord = aligned ? aligned[wordIndex] : null;
        wordIndex++;
        const nextToken = tokens.slice(i + 1).find(t => !t.isMarker);
        const followingLetter = nextToken ? firstArabicLetter(nextToken.text) : null;
        return (
          <Fragment key={i}>
            <button
              type="button"
              onClick={() => handleWordTap(tok.text, quranWord)}
              className="inline cursor-pointer rounded-lg px-1 -mx-0.5 hover:bg-palm-500/15 active:bg-palm-500/30 transition-colors"
              aria-label={`Word meaning: ${tok.text}`}
            >
              {tajweedOn
                ? colorizeTajweed(tok.text, { followingLetter }).map((seg, j) => (
                    <span key={j} className={seg.className ? `tajweed ${seg.className}` : undefined}>
                      {seg.text}
                    </span>
                  ))
                : tok.text}
            </button>{' '}
          </Fragment>
        );
      });
    }
    if (tajweedOn) {
      return colorizeTajweed(ayah.text).map((seg, i) => (
        <span key={i} className={seg.className ? `tajweed ${seg.className}` : undefined}>
          {seg.text}
        </span>
      ));
    }
    return <span dangerouslySetInnerHTML={{ __html: parseTajweed(ayah.text) }} />;
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <NoorMascot state="thinking" size={104} />
      </div>
    );
  }

  const totalAyahsCount = surah?.ayahs?.length || 0;
  const surahMasteredCount = surah?.ayahs?.filter(a => masteredAyahs.includes(`${surah.number}:${a.numberInSurah}`)).length || 0;
  const masteryPercent = totalAyahsCount > 0 ? Math.round((surahMasteredCount / totalAyahsCount) * 100) : 0;

  return (
    <div className="surface-night -mx-0 min-h-screen px-4 py-5 sm:px-6">
     <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center gap-3">
        <Link to="/quran" aria-label="Wapas Quran ki fehrist"
          className="btn-press flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFF6E0] text-[#10332F]">
          <ArrowLeft size={22} strokeWidth={2.6} />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="font-display truncate text-[26px] font-extrabold leading-tight text-[#FFF6E0]">
            {surah.englishName}
          </h1>
          <p className="text-[15px] font-bold text-[#E8D3A2]">
            {surah.number} · {surah.englishNameTranslation} · {totalAyahsCount} ayah
            {surahMasteredCount > 0 ? ` · ${surahMasteredCount} yaad ho gayi` : ' · pehle suno, phir parho'}
          </p>
        </div>
        <span className="font-quran hidden shrink-0 text-[24px] font-bold text-[#FFC531] sm:block" dir="rtl">{surah.name}</span>
      </div>
      <div className="mb-4 flex items-center gap-3">
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/15" aria-label={`Yaad ki hui ayah ${surahMasteredCount} of ${totalAyahsCount}`}>
          <div className="h-full bg-[#F5A623]" style={{ width: `${masteryPercent}%` }} />
        </div>
        <button type="button" onClick={handleDownload} disabled={isDownloaded || isDownloading}
          className="btn-press inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-full border-2 border-[#C8A86B] px-4 text-[15px] font-extrabold text-[#FFF6E0] disabled:opacity-60">
          {isDownloaded ? <><CheckCircle2 size={17} /> Offline tayyar</>
            : isDownloading ? <><Loader2 size={17} className="animate-spin" /> {downloadProgress}%</>
            : <><DownloadCloud size={17} /> Offline rakho</>}
        </button>
      </div>

      {/* Rules Legend */}
      <div className="mb-4">
        <button
          onClick={() => setShowLegend(!showLegend)}
          className="flex items-center gap-2 min-h-[52px] text-[16px] font-extrabold text-[#E8D3A2] mx-auto"
        >
          <Info size={16} /> {showLegend ? 'Qawaid chhupao' : 'Tajweed ke rang samjho'}
        </button>
        {showLegend && (
          <div className="card-surface p-5 rounded-[2rem] mt-4 animate-fade-in-up">
            <div className="flex border-b border-palm-900/10 dark:border-white/5 pb-2 mb-4 justify-center gap-6">
              <button
                onClick={() => setLegendTab('tajweed')}
                className={`pb-2 text-xs font-semibold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${legendTab === 'tajweed' ? 'text-[#8A5A00] dark:text-[#FFC531] border-gold-500' : 'text-[var(--ink-2)] dark:text-[#D8C9A8] border-transparent hover:text-[var(--green)] dark:hover:text-white'}`}
              >
                Tajweed Rules
              </button>
              <button
                onClick={() => setLegendTab('stopping')}
                className={`pb-2 text-xs font-semibold uppercase tracking-wider transition-all border-b-2 cursor-pointer ${legendTab === 'stopping' ? 'text-[#8A5A00] dark:text-[#FFC531] border-gold-500' : 'text-[var(--ink-2)] dark:text-[#D8C9A8] border-transparent hover:text-[var(--green)] dark:hover:text-white'}`}
              >
                Quran Stopping Rules (Waqf)
              </button>
            </div>
            
            {legendTab === 'tajweed' ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#15803D]"></span><span className="text-[var(--ink-2)] dark:text-[#D8C9A8]">Ghunnah (Nasalization)</span></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#1D4ED8]"></span><span className="text-[var(--ink-2)] dark:text-[#D8C9A8]">Ikhfa (Hidden)</span></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#5C4A3A]"></span><span className="text-[var(--ink-2)] dark:text-[#D8C9A8]">Idgham (Merge)</span></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#0E7490]"></span><span className="text-[var(--ink-2)] dark:text-[#D8C9A8]">Iqlab (Conversion)</span></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#92400E]"></span><span className="text-[var(--ink-2)] dark:text-[#D8C9A8]">Qalqalah (Echoing)</span></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#A83E28]"></span><span className="text-[var(--ink-2)] dark:text-[#D8C9A8]">Madd (Prolongation)</span></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[#BE123C] dark:text-rose-300 font-bold text-lg flex items-center justify-center shrink-0 font-urdu">
                    مـ
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[var(--ink)] dark:text-white font-semibold text-sm block mb-0.5">مـ (Waqf e Lazim)</span>
                    <span className="text-[var(--ink-2)] dark:text-[#D8C9A8] text-xs leading-relaxed block">Compulsory Stop: You must stop to avoid changing the meaning.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[#1D4ED8] dark:text-blue-300 font-bold text-lg flex items-center justify-center shrink-0 font-urdu">
                    ج
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[var(--ink)] dark:text-white font-semibold text-sm block mb-0.5">ج (Waqf e Jaaiz)</span>
                    <span className="text-[var(--ink-2)] dark:text-[#D8C9A8] text-xs leading-relaxed block">Permissible Stop: You can pause or continue. Stopping is preferred.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 text-[var(--red)] dark:text-red-300 font-bold text-lg flex items-center justify-center shrink-0 font-urdu">
                    لا
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[var(--ink)] dark:text-white font-semibold text-sm block mb-0.5">لا (Laa)</span>
                    <span className="text-[var(--ink-2)] dark:text-[#D8C9A8] text-xs leading-relaxed block">No Stopping: Do not stop at this mark to preserve flow/meaning.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[#047857] dark:text-emerald-300 font-bold text-sm flex items-center justify-center shrink-0 font-urdu">
                    صلی
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[var(--ink)] dark:text-white font-semibold text-sm block mb-0.5">صلی (Al-Wasl Awlaa)</span>
                    <span className="text-[var(--ink-2)] dark:text-[#D8C9A8] text-xs leading-relaxed block">Preference for Continuation: Better to continue without pausing.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[#92400E] dark:text-amber-300 font-bold text-sm flex items-center justify-center shrink-0 font-urdu">
                    قلی
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[var(--ink)] dark:text-white font-semibold text-sm block mb-0.5">قلی (Al-Waqf Awlaa)</span>
                    <span className="text-[var(--ink-2)] dark:text-[#D8C9A8] text-xs leading-relaxed block">Preference for Stopping: Stopping here is better.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-palm-500/10 border border-palm-500/20 text-[#0F766E] dark:text-teal-300 font-bold text-base flex items-center justify-center shrink-0">
                    ∴
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[var(--ink)] dark:text-white font-semibold text-sm block mb-0.5">∴ (Mu'anaqah)</span>
                    <span className="text-[var(--ink-2)] dark:text-[#D8C9A8] text-xs leading-relaxed block">Embracing Stop: You must pause at one of the two symbols, but not both.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-[#854D0E] dark:text-yellow-300 font-bold text-base flex items-center justify-center shrink-0 font-urdu">
                    س
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[var(--ink)] dark:text-white font-semibold text-sm block mb-0.5">س / ؀ (Saktah)</span>
                    <span className="text-[var(--ink-2)] dark:text-[#D8C9A8] text-xs leading-relaxed block">Silence Symbol: Pause briefly without breaking/taking breath.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-[#854D0E] dark:text-yellow-300 font-bold text-xs flex items-center justify-center shrink-0 font-urdu">
                    وقفہ
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[var(--ink)] dark:text-white font-semibold text-sm block mb-0.5">وقفہ (Waqfah)</span>
                    <span className="text-[var(--ink-2)] dark:text-[#D8C9A8] text-xs leading-relaxed block">Longer Pause: Pause for longer without breaking/taking breath.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[#92400E] dark:text-amber-300 font-bold text-lg flex items-center justify-center shrink-0 font-urdu">
                    ط
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[var(--ink)] dark:text-white font-semibold text-sm block mb-0.5">ط (Waqf e Mutlaq)</span>
                    <span className="text-[var(--ink-2)] dark:text-[#D8C9A8] text-xs leading-relaxed block">Absolute Pause: Pause, take a breath, and then continue.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-cream-100 dark:bg-white/[0.03] border border-palm-900/10 dark:border-white/5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[#047857] dark:text-emerald-300 font-bold text-lg flex items-center justify-center shrink-0 font-urdu">
                    ۝
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[var(--ink)] dark:text-white font-semibold text-sm block mb-0.5">۝ (Waqf e Taam)</span>
                    <span className="text-[var(--ink-2)] dark:text-[#D8C9A8] text-xs leading-relaxed block">Conclusion of Verse: Standard recommendation to pause at the end of an Ayah.</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Phase 4: Learning Tools (Furqan-inspired) — Phase 5 segmented pill control.
          (Hide & Recite lives in each ayah's PracticeRecitation card, same pill language.) */}
      <div className="mb-5">
        <div className="flex items-center justify-center">
          <div className="segmented" role="group" aria-label="Surah learning tools">
            <button
              onClick={() => setTajweedOn(v => !v)}
              aria-pressed={tajweedOn}
              className={`segmented-btn ${tajweedOn ? 'segmented-btn-active' : ''}`}
            >
               Tajweed ke rang {tajweedOn && <span className="text-[10px] font-black bg-white/25 px-2 py-0.5 rounded-full">ON</span>}
            </button>
            <button
              onClick={() => setWordMode(v => !v)}
              aria-pressed={wordMode}
              className={`segmented-btn ${wordMode ? 'segmented-btn-active-gold' : ''}`}
            >
               Lafz dabao {wordMode && <span className="text-[10px] font-black bg-black/15 px-2 py-0.5 rounded-full">ON</span>}
            </button>
          </div>
        </div>

        {tajweedOn && (
          <div className="card-surface p-5 rounded-[2rem] mt-4 animate-fade-in-up">
            <p className="text-center text-[#8A5A00] dark:text-[#FFC531] font-bold text-sm mb-1">
               Tajweed ke rang — har rang ek awaaz sikhata hai!
            </p>
            <p className="text-center text-[var(--ink-2)] dark:text-[#D8C9A8] text-xs mb-4">
              Every colour teaches a sound. This is a learning aid to help you read beautifully.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TAJWEED_KID_LEGEND.map(item => (
                <div key={item.className} className="flex items-center gap-2.5 text-sm">
                  <span className="w-3.5 h-3.5 rounded-full shrink-0 ring-2 ring-black/5 dark:ring-white/10" style={{ backgroundColor: item.color }}></span>
                  <span className="text-[var(--ink)] dark:text-white font-semibold">{item.name}:</span>
                  <span className="text-[var(--ink-2)] dark:text-[#D8C9A8]">{item.kidText}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {wordMode && (
          <p className="text-center text-[var(--ink-2)] dark:text-[#D8C9A8] font-medium text-sm mt-4 animate-fade-in-up">
             Kisi bhi Arabic lafz ko tap karo — us ka matlab neeche khul jayega!
          </p>
        )}
      </div>

      {/* Ayahs */}
      <div className="space-y-6">
        {surah.ayahs.map(ayah => (
          <div
            key={ayah.numberInSurah}
            id={`ayah-${ayah.numberInSurah}`}
            className={`mihrab p-5 pt-6 sm:p-7 sm:pt-8 group relative ${
              highlightAyah === ayah.numberInSurah ? 'outline-[3px] outline-dashed outline-[#F5A623] outline-offset-4' : ''
            }`}
          >
            <div className="ayah-inner mb-2">
              <div className="mb-1 flex items-center justify-between">
                <div className="relative w-11 h-11 shrink-0">
                  <div className="absolute inset-0 rotate-45 rounded-[12px] bg-[var(--green)] border-2 border-gold-400/70" />
                  <div className="absolute inset-0 flex items-center justify-center text-white font-black text-sm">
                    {ayah.numberInSurah}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleAyahBookmark(ayah)}
                  aria-pressed={ayahBookmarkKeys.includes(`${surah.number}:${ayah.numberInSurah}`)}
                  aria-label={ayahBookmarkKeys.includes(`${surah.number}:${ayah.numberInSurah}`) ? 'Remove ayah bookmark' : 'Bookmark this ayah'}
                  title={ayahBookmarkKeys.includes(`${surah.number}:${ayah.numberInSurah}`) ? 'Bookmarked! Tap to remove' : 'Bookmark this ayah'}
                  className="w-11 h-11 shrink-0 rounded-full bg-cream-100 dark:bg-night-800 flex items-center justify-center border border-palm-900/10 dark:border-white/10 hover:border-gold-400/60 active:scale-90 transition-all cursor-pointer"
                >
                  <Bookmark
                    size={17}
                    className={ayahBookmarkKeys.includes(`${surah.number}:${ayah.numberInSurah}`) ? 'fill-gold-400 text-gold-500' : 'text-slate-300'}
                  />
                </button>
                {masteredAyahs.includes(`${surah.number}:${ayah.numberInSurah}`) && (
                  <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-300 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full">
                    <CheckCircle2 size={14} /> Yaad ho gayi
                  </span>
                )}
              </div>

              {/* The Uthmani Text (blurred in Hide & Recite mode). Phase 4 modes:
                  Lafz dabao buttons, Tajweed ke rang, or the classic rendering. */}
              <div
                className={`text-center text-[44px] font-quran font-bold leading-[1.95] text-[#10332F] transition-opacity duration-300 ${
                  hideState[ayah.numberInSurah]?.hidden && !hideState[ayah.numberInSurah]?.peeking
                    ? ' select-none pointer-events-none'
                    : ''
                }`}
                dir="rtl"
                aria-hidden={!!(hideState[ayah.numberInSurah]?.hidden && !hideState[ayah.numberInSurah]?.peeking)}
              >
                {revealState[ayah.numberInSurah]?.active
                  ? renderRevealText(ayah, revealState[ayah.numberInSurah]?.revealed || 0)
                  : renderAyahText(ayah)}
              </div>
            </div>

            {/* Translations — inset from the arch curve so RTL/LTR lines
                wrap inside the block instead of spilling past its edge */}
            <div className="ayah-inner space-y-4">
              {/* Urdu Translation */}
              <p className="font-nastaliq text-right text-[19px] sm:text-[21px] leading-loose text-[var(--ink)] [overflow-wrap:anywhere]" dir="rtl">
                {ayah.translation?.ur}
              </p>

              {/* English Translation */}
              <p className="text-left text-[16px] sm:text-[17px] font-bold leading-relaxed text-[var(--ink-2)] [overflow-wrap:anywhere]" dir="ltr">
                {ayah.translation?.en}
              </p>
            </div>

            {/* Listen and Practice */}
            <div className="surface-night -mx-5 -mb-5 mt-6 rounded-b-[1.1rem] px-5 pb-6 pt-5 sm:-mx-7 sm:-mb-7 sm:px-7">
              <AudioPlayer listenLabel="Pehle suno" audioUrl={`${API_BASE}/api/quran/audio?url=${encodeURIComponent(ayah.audio)}`} storyId={null} />
              <PracticeRecitation
                surahNumber={surah.number}
                ayahNumber={ayah.numberInSurah}
                targetText={ayah.text}
                hideMode={!!hideState[ayah.numberInSurah]?.hidden}
                onToggleHideMode={(enabled) => handleToggleHide(ayah.numberInSurah, enabled)}
                onPeek={() => handlePeek(ayah.numberInSurah)}
                revealMode={!!revealState[ayah.numberInSurah]?.active}
                onToggleRevealMode={(enabled) => handleToggleReveal(ayah.numberInSurah, enabled)}
                onRevealProgress={(count) => handleRevealProgress(ayah.numberInSurah, count)}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Lafz dabao bottom sheet */}
      <WordMeaningSheet selection={selectedWord} onClose={() => setSelectedWord(null)} />
     </div>
    </div>
  );
}
