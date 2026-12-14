import { useEffect, useRef, useState } from 'react';
import { X, BookOpen, Volume2, Square } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// WordMeaningSheet — friendly bottom sheet shown when a child taps a word in
// Tap-a-Word mode (Phase 4). `selection` = { word, info } where info comes
// from services/wordByWord.getWordInfo(); info is null when no source knows
// the word — we then say so honestly instead of inventing a meaning.
//
// Phase 8: when info.audioUrl exists (Quran.com word-by-word words only —
// the URL pattern was verified live before shipping), a big "Sunno!" button
// plays that single word's pronunciation. Audio is created lazily on tap,
// never auto-played, and stops when the sheet closes or the word changes.
// ─────────────────────────────────────────────────────────────────────────────

export default function WordMeaningSheet({ selection, onClose }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlaying(false);
  };

  // Stop playback whenever the selected word changes or the sheet closes.
  // (setState here is intentional: the playing indicator must reset with it.)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    stopAudio();
  }, [selection]);

  useEffect(() => stopAudio, []);

  if (!selection) return null;
  const { word, info } = selection;

  const togglePlay = () => {
    if (!info?.audioUrl) return;
    if (playing) {
      stopAudio();
      return;
    }
    const audio = new Audio(info.audioUrl);
    audioRef.current = audio;
    audio.onended = () => setPlaying(false);
    audio.onerror = () => stopAudio();
    audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => stopAudio());
  };

  const handleClose = () => {
    stopAudio();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <button
        aria-label="Close word meaning"
        onClick={handleClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px] cursor-pointer"
      />
      {/* Sheet */}
      <div className="relative w-full max-w-3xl max-h-[85dvh] overflow-y-auto bg-gradient-to-b from-[#0a4a30] to-[#053624] border-t-2 border-x border-amber-400/50 rounded-t-3xl px-6 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(0,0,0,0.5)] animate-fade-in-up">
        <button
          onClick={handleClose}
          aria-label="Close"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-3">
          <BookOpen size={14} /> Word Explorer
        </div>

        <div className="text-center">
          <div className="text-5xl md:text-6xl font-quran text-white leading-snug mb-3" dir="rtl">
            {word}
          </div>

          {info ? (
            <>
              {info.transliteration && (
                <p className="text-amber-300 italic text-lg mb-1">“{info.transliteration}”</p>
              )}
              {info.meaning && (
                <p className="text-white text-xl font-semibold mb-1">{info.meaning}</p>
              )}
              {info.urduMeaning && (
                <p className="text-slate-300 text-lg font-nastaliq" dir="rtl">{info.urduMeaning}</p>
              )}
              {info.audioUrl && (
                <button
                  onClick={togglePlay}
                  aria-label={playing ? 'Stop word sound' : 'Listen to this word'}
                  className="mt-4 inline-flex items-center gap-2 min-h-[52px] px-7 py-3 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-[#053624] font-black text-base shadow-[0_0_20px_rgba(245,158,11,0.35)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                >
                  {playing ? <Square size={20} /> : <Volume2 size={22} />}
                  {playing ? 'Ruko' : 'Sunno'}
                </button>
              )}
              <p className="text-slate-500 text-[11px] mt-4">Source: {info.source}</p>
            </>
          ) : (
            <>
              <p className="text-white text-lg font-semibold mb-1">
                Is lafz ka matlab jald aa raha hai.
              </p>
              <p className="text-slate-400 text-sm">
                We are still adding this word to the Word Bank. Abhi is lafz ko zor se
                parho — tum bohat acha kar rahe ho.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
