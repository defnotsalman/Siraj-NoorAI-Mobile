import { useState, useEffect } from 'react';
import API_BASE from '../services/api';
import { Link } from 'react-router-dom';
import { BookOpen, Search, Loader2, Sparkles, CheckCircle2, Star, History } from 'lucide-react';
import useAuth from '../hooks/useAuth';

export default function Quran() {
  const { user } = useAuth();
  const [surahs, setSurahs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [masteredAyahs, setMasteredAyahs] = useState([]);

  useEffect(() => {
    const loadMastered = () => {
      const key = user?.id ? `masteredAyahs_${user.id}` : 'masteredAyahs_guest';
      const data = JSON.parse(localStorage.getItem(key) || '[]');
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
    fetch(`${API_BASE}/api/quran/surahs`)
      .then(res => res.json())
      .then(data => {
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
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <BookOpen className="text-amber-500" />
            Juz' Amma — Para 30
          </h1>
          <p className="text-slate-400">Read, listen, and practice your recitation of the last Juz of the Quran.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/recitation-history"
            className="flex items-center gap-2 min-h-[44px] px-5 py-3 rounded-full bg-white/5 border border-white/10 text-slate-200 font-bold text-sm hover:bg-white/10 transition-colors"
          >
            <History size={16} className="text-amber-400" /> My Recitation History
          </Link>
          <Link
            to="/vocab"
            className="flex items-center gap-2 min-h-[44px] px-5 py-3 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900 font-black text-sm hover:scale-105 transition-transform shadow-[0_0_20px_rgba(245,158,11,0.3)]"
          >
            <Sparkles size={16} /> Explore Word Magic 🔮
          </Link>
        </div>
      </div>

      <div className="relative mb-8">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
        <input 
          type="text" 
          placeholder="Search by Surah name or number..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-[#141824] border border-[#2A2F3E] rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-amber-400 transition-colors"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSurahs.map(surah => {
            const countMastered = masteredAyahs.filter(a => a.startsWith(`${surah.number}:`)).length;
            const isFullyMastered = countMastered > 0 && countMastered === surah.numberOfAyahs;

            return (
              <Link 
                key={surah.number} 
                to={`/quran/${surah.number}`}
                className={`glass-panel p-4 flex items-center gap-4 hover:bg-[#1a2035] transition-all group rounded-2xl border relative overflow-hidden ${
                  isFullyMastered ? 'border-amber-400/50 shadow-[0_0_15px_rgba(245,158,11,0.2)]' : 'border-white/5 hover:border-amber-500/50'
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 font-bold group-hover:bg-amber-500 group-hover:text-white transition-colors shrink-0">
                  {surah.number}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-white group-hover:text-amber-400 transition-colors truncate">
                    {surah.englishName}
                  </h3>
                  <p className="text-xs text-slate-400 truncate">
                    {surah.englishNameTranslation} • {surah.numberOfAyahs} Ayahs
                  </p>
                  
                  {countMastered > 0 && (
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-amber-400">
                      <Star size={10} className="fill-amber-400" />
                      <span>{countMastered}/{surah.numberOfAyahs} Mastered</span>
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <h3 className="font-nastaliq text-xl text-white opacity-90">{surah.name}</h3>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
