import { useState, useEffect } from 'react';
import API_BASE from '../services/api';
import { fetchJsonCached } from '../services/offlineCache';
import { Link } from 'react-router-dom';
import { BookOpen, Search, Loader2, Sparkles, CheckCircle2, Star, History } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { safeParseArray } from '../utils/safeStorage.js';
import NoorMascot from '../components/NoorMascot';
import { Stagger, SkeletonCard } from '../components/motion';

export default function Quran() {
  const { user } = useAuth();
  const [surahs, setSurahs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [masteredAyahs, setMasteredAyahs] = useState([]);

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

  useEffect(() => {
    fetchJsonCached(`${API_BASE}/api/quran/surahs`)
      .then(({ data }) => {
        setSurahs(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load surahs:", err);
        setLoading(false);
      });
  }, []);

  const filteredSurahs = surahs.filter(s => 
    s.englishName.toLowerCase().includes(search.toLowerCase()) || 
    s.name.includes(search) || 
    s.number.toString() === search
  );

  return (
    <div className="surface-night min-h-screen px-4 py-6 sm:px-6"><div className="mx-auto max-w-6xl">
      <div className="mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[36px] font-extrabold text-[#FFF6E0] mb-1 flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[var(--green)] text-white flex items-center justify-center  rotate-3">
              <BookOpen size={22} />
            </span>
            Quran parho
          </h1>
          <p className="text-[16px] font-bold text-[#E8D3A2]">Ek surah chuno — pehle suno, phir Noor ke saath parho.</p>
        </div>

        <NoorMascot state="idle" size={72} className="shrink-0 hidden sm:block" />
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/recitation-history"
            className="flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-full card-surface text-slate-700 dark:text-slate-200 font-bold text-sm btn-press"
          >
            <History size={16} className="text-gold-500" /> Meri tilawat
          </Link>
          <Link
            to="/vocab"
            className="flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-full bg-[var(--gold)] text-[var(--ink)] font-black text-sm  btn-press"
          >
            <Sparkles size={16} /> Quran ke alfaaz 
          </Link>
        </div>
      </div>

      <div className="relative mb-8">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ink-2)] dark:text-slate-300" size={20} />
        <input
          type="text"
          placeholder="Surah ka naam ya number likho…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white dark:bg-night-900 border border-palm-900/15 dark:border-white/10 rounded-full py-4 pl-12 pr-4 text-[var(--ink)] dark:text-white placeholder:text-[var(--ink-2)] dark:placeholder:text-[#D8C9A8] focus:outline-none focus:border-palm-500 focus:ring-2 focus:ring-palm-500/30 transition-all shadow-soft dark:shadow-none"
        />
      </div>

      {loading ? (
        <div>
          <NoorMascot state="thinking" size={88} className="mx-auto mb-6 block" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
        </div>
      ) : (
        <Stagger itemClassName="h-full" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {filteredSurahs.map(surah => {
            const countMastered = masteredAyahs.filter(a => a.startsWith(`${surah.number}:`)).length;
            const isFullyMastered = countMastered > 0 && countMastered === surah.numberOfAyahs;

            return (
              <Link
                key={surah.number}
                to={`/quran/${surah.number}`}
                className={`signpost p-4 flex min-h-[76px] items-center gap-4 group relative ${
                  isFullyMastered ? 'ring-2 ring-gold-400 ' : ''
                }`}
              >
                {/* Surah number medallion — rotated diamond with gold ring */}
                <div className="relative w-12 h-12 shrink-0">
                  <div className="absolute inset-0 rotate-45 rounded-[14px] bg-[var(--green)] border-2 border-gold-400/70  group-hover:rotate-[135deg] transition-transform duration-500" />
                  <div className="absolute inset-0 flex items-center justify-center text-white font-black text-sm">
                    {surah.number}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display text-[19px] font-extrabold text-[#10332F] truncate">
                    {surah.englishName}
                  </h3>
                  <p className="text-[14px] font-bold text-[var(--ink-2)] truncate">
                    {surah.englishNameTranslation} · {surah.numberOfAyahs} ayah
                  </p>

                  {countMastered > 0 && (
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-[#8A5A00]">
                      <Star size={10} className="fill-gold-400 text-gold-400" />
                      <span>{countMastered}/{surah.numberOfAyahs} yaad ho gayi</span>
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <h3 className="font-quran text-[24px] font-bold text-[#1F6B4A]">{surah.name}</h3>
                </div>
                {isFullyMastered && (
                  <CheckCircle2 size={18} className="absolute top-2.5 right-2.5 text-gold-500 fill-gold-100 dark:fill-transparent" />
                )}
              </Link>
            );
          })}
        </Stagger>
      )}
     </div>
    </div>
  );
}
