import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play } from 'lucide-react';
import API_BASE from '../services/api';
import { fetchJsonCached } from '../services/offlineCache';
import { getStoryAudioUrl } from '../services/speech';
import { getDailyDua } from '../data/dailyDuas';
import NoorMascot from '../components/NoorMascot';
import { Stagger } from '../components/motion';

// Bedtime audio mode (Phase 14 trust pack): dim screen, existing story
// narration audio only (stories with hasAudio), sleep timer that stops
// playback. No new audio content is invented.
export default function Bedtime() {
  const [stories, setStories] = useState(null);
  const [error, setError] = useState('');
  const [playingId, setPlayingId] = useState(null);
  const [timerMin, setTimerMin] = useState(20);
  const [remainingSec, setRemainingSec] = useState(null);
  const audioRef = useRef(null);
  const dua = getDailyDua();

  useEffect(() => {
    fetchJsonCached(`${API_BASE}/api/stories`)
      .then(({ data }) => setStories((data || []).filter((s) => s.hasAudio)))
      .catch(() => { setStories([]); setError('Kahaniyan load nahi huin — internet check karein.'); });
    return () => { audioRef.current?.pause(); };
  }, []);

  // Sleep timer countdown while playing.
  useEffect(() => {
    if (playingId === null || remainingSec === null) return;
    const t = setInterval(() => {
      setRemainingSec((s) => {
        if (s === null || s <= 1) {
          audioRef.current?.pause();
          setPlayingId(null);
          return null;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playingId, remainingSec === null]);

  const toggle = (story) => {
    if (playingId === story.id) {
      audioRef.current?.pause();
      setPlayingId(null);
      setRemainingSec(null);
      return;
    }
    if (!audioRef.current) audioRef.current = new Audio();
    audioRef.current.src = getStoryAudioUrl(story.id);
    audioRef.current.onended = () => { setPlayingId(null); setRemainingSec(null); };
    audioRef.current.play().catch(() => setError('Awaaz nahi chali — dobara koshish karein.'));
    setPlayingId(story.id);
    setRemainingSec(timerMin > 0 ? timerMin * 60 : null);
  };

  const mmss = remainingSec === null ? null : `${Math.floor(remainingSec / 60)}:${String(remainingSec % 60).padStart(2, '0')}`;

  return (
    <div className="min-h-screen bg-palm-950 text-palm-50 px-4 py-10">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <NoorMascot state="sleeping" size={118} className="mx-auto mb-3" />
          <h1 className="text-3xl font-black mb-2">Sonay se pehle ki kahani</h1>
          <p className="text-palm-200 text-sm">Screen andheri hai, bas kahani suno aur so jao.</p>
        </div>

        <div className="rounded-[1.5rem] border border-gold-400/30 bg-white/5 p-5 mb-6 text-center">
          <p className="text-xs font-black uppercase tracking-wider text-gold-300 mb-2">Aaj ki Dua — {dua.occasion}</p>
          <p className="text-2xl font-quran leading-[2] mb-2" dir="rtl">{dua.arabic}</p>
          <p className="text-sm text-palm-200">{dua.meaning}</p>
        </div>

        <div className="flex items-center justify-center gap-2.5 mb-6 flex-wrap">
          <span className="text-sm font-bold text-palm-200">Neend ka timer:</span>
          {[0, 10, 20, 30].map((min) => (
            <button key={min} type="button" aria-pressed={timerMin === min}
              onClick={() => { setTimerMin(min); if (playingId !== null) setRemainingSec(min > 0 ? min * 60 : null); }}
              className={`min-h-[44px] px-4 py-2 rounded-full font-bold text-sm btn-press border ${
                timerMin === min ? 'bg-[var(--gold)] text-[var(--ink)] border-gold-400' : 'border-gold-400/40 text-gold-300'
              }`}>
              {min === 0 ? 'Band' : `${min} minute`}
            </button>
          ))}
          {mmss && <span className="text-sm font-black text-gold-300">Band honay mein {mmss}</span>}
        </div>

        {error && <p className="text-center text-sm font-semibold text-rose-300 mb-4">{error}</p>}
        {stories === null ? (
          <div className="flex justify-center py-10"><Loader2 className="animate-spin text-gold-400" size={36} /></div>
        ) : (
          <Stagger as="ul" className="space-y-3">
            {stories.map((story) => (
              <li key={story.id}>
                <button type="button" onClick={() => toggle(story)}
                  className={`w-full flex items-center gap-4 rounded-[1.5rem] border px-5 py-4 text-left btn-press ${
                    playingId === story.id ? 'border-gold-400/70 bg-gold-400/10' : 'border-white/10 bg-white/5'
                  }`}>
                  <span className="w-12 h-12 rounded-full bg-gold-400/20 border border-gold-400/40 flex items-center justify-center shrink-0 text-gold-300">
                    {playingId === story.id ? <Pause size={20} /> : <Play size={20} />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-lg truncate">{story.urduTitle || story.title}</span>
                    <span className="block text-sm text-palm-200">{playingId === story.id ? 'Chal rahi hai…' : 'Sunne ke liye dabao'}</span>
                  </span>
                </button>
              </li>
            ))}
          </Stagger>
        )}
      </div>
    </div>
  );
}
