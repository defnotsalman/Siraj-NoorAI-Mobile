import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Loader2, BookOpen, Mic, Flame, Star, TrendingUp, Target, History, MoonStar, BookMarked, Bookmark, RotateCcw, Smartphone } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { supabase } from '../supabase/supabaseClient';
import { getRecitationAttempts, getMistakeStats } from '../services/recitationHistory';
import { getPrayerLog, PRAYER_LOG_EVENT } from '../services/prayerLog';
import { getHifzLog, HIFZ_LOG_EVENT } from '../services/hifzLog';
import { getAyahBookmarks, AYAH_BOOKMARKS_EVENT } from '../services/ayahBookmarks';
import { summarizeLocalProgress } from '../utils/parentLocalProgress';
import WeeklyReportCard from '../components/WeeklyReportCard';
import NoorMascot from '../components/NoorMascot';
import { Stagger, CountUp, SkeletonCard } from '../components/motion';

/** Read this device's local logs and summarize them (Phase 12). */
function readLocalProgress() {
  return summarizeLocalProgress({
    prayerLog: getPrayerLog(),
    hifzLog: getHifzLog(),
    bookmarks: getAyahBookmarks(),
  });
}

/**
 * Parent Dashboard (/parent)
 *
 * NOTE on the data model: this app has a single-profile model — each
 * Supabase account holds ONE child profile (public.users row: displayName,
 * age, xp, streak, storiesRead). There is no parent<->child account linking
 * in the schema, so this dashboard shows the signed-in account's child
 * profile, reading progress and recitation history — i.e. a parent signs
 * in with the family account to review their child's progress.
 */
export default function Parent() {
  const { user, profile } = useAuth();
  const [attempts, setAttempts] = useState([]);
  const [stats, setStats] = useState({ totalMistakes: 0, byIssue: [], byLetter: [] });
  const [storiesCompleted, setStoriesCompleted] = useState(null);
  const [loading, setLoading] = useState(true);
  // Same-device progress (Namaz/Hifz/bookmarks live in localStorage only,
  // Phase 8/11) — read directly, and refresh live if the child ticks a
  // prayer or surah in another tab/view on this phone.
  const [local, setLocal] = useState(readLocalProgress);

  useEffect(() => {
    const refresh = () => setLocal(readLocalProgress());
    const events = [PRAYER_LOG_EVENT, HIFZ_LOG_EVENT, AYAH_BOOKMARKS_EVENT];
    events.forEach((e) => window.addEventListener(e, refresh));
    return () => events.forEach((e) => window.removeEventListener(e, refresh));
  }, []);

  useEffect(() => {
    // Guests never reach this page (ProtectedRoute), and the effect
    // re-runs when the signed-in user becomes available.
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      const [attemptRows, mistakeStats, readingRes] = await Promise.all([
        getRecitationAttempts(user.id, 50),
        getMistakeStats(user.id),
        supabase
          .from('reading_progress')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('completed', true),
      ]);
      if (!cancelled) {
        setAttempts(attemptRows);
        setStats(mistakeStats);
        setStoriesCompleted(readingRes?.count ?? null);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin text-[#8A5A00] dark:text-[#FFC531]" size={40} />
      </div>
    );
  }

  const childName = profile?.displayName || 'Your child';
  // Oldest -> newest for the trend bars (last 10 attempts)
  const trend = [...attempts].slice(0, 10).reverse();
  const avgScore = attempts.length
    ? Math.round(attempts.reduce((sum, a) => sum + (a.score || 0), 0) / attempts.length)
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-palm-950 dark:text-white mb-2 flex items-center gap-3">
          <NoorMascot state="idle" size={60} className="shrink-0" />
          <ShieldCheck className="text-palm-600 dark:text-gold-500" />
          Walidain ka safha
        </h1>
        <p className="text-[var(--ink-2)] dark:text-[#D8C9A8] font-medium">
          {childName} ki parhai ek nazar mein — kahaniyan, Qaida aur tilawat.
        </p>
      </div>

      {/* Summary cards */}
      <Stagger itemClassName="h-full" className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="card-surface rounded-3xl p-5 card-pop">
          <BookOpen className="text-palm-600 dark:text-emerald-400 mb-2" size={20} />
          <p className="text-2xl font-black text-palm-950 dark:text-white">{storiesCompleted ?? profile?.storiesRead ?? 0}</p>
          <p className="text-xs text-[var(--ink-2)] dark:text-[#D8C9A8] font-medium">Kahaniyan mukammal</p>
        </div>
        <div className="card-surface rounded-3xl p-5 card-pop">
          <Mic className="text-[var(--green)] dark:text-palm-400 mb-2" size={20} />
          <p className="text-2xl font-black text-palm-950 dark:text-white"><CountUp value={attempts.length} /></p>
          <p className="text-xs text-[var(--ink-2)] dark:text-[#D8C9A8] font-medium">Tilawat ki koshishein</p>
        </div>
        <div className="card-surface rounded-3xl p-5 card-pop">
          <Star className="text-[#8A5A00] dark:text-[#FFC531] mb-2" size={20} />
          <p className="text-2xl font-black text-palm-950 dark:text-white"><CountUp value={profile?.xp ?? 0} /> XP</p>
          <p className="text-xs text-[var(--ink-2)] dark:text-[#D8C9A8] font-medium">Level {Math.floor((profile?.xp || 0) / 100) + 1}</p>
        </div>
        <div className="card-surface rounded-3xl p-5 card-pop">
          <Flame className="text-[#9A3412] dark:text-orange-400 mb-2" size={20} />
          <p className="text-2xl font-black text-palm-950 dark:text-white"><CountUp value={profile?.streak ?? 0} /> days</p>
          <p className="text-xs text-[var(--ink-2)] dark:text-[#D8C9A8] font-medium">Din lagataar</p>
        </div>
      </Stagger>

      <WeeklyReportCard childName={childName} xp={profile?.xp ?? 0} streak={profile?.streak ?? 0} />

      {/* Same-device progress: Namaz, Hifz aur bookmarks is phone par save
          hote hain (localStorage) — Supabase migration ke baghair bhi yahan
          dikh sakte hain kyun ke Parent Dashboard isi phone par khula hai. */}
      <div className="card-surface rounded-[2rem] p-6 mb-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-transparent" />
        <div className="flex items-center justify-between gap-3 mb-1">
          <h2 className="text-palm-950 dark:text-white font-semibold flex items-center gap-2">
            <Smartphone className="text-palm-600 dark:text-gold-500" size={18} />
            Is phone par save progress
          </h2>
          <span className="text-[10px] bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-2.5 py-0.5 rounded-full border border-palm-600/20 dark:border-palm-400/30 font-bold whitespace-nowrap">
            Sirf is phone par
          </span>
        </div>
        <p className="text-xs text-[var(--ink-2)] dark:text-[#D8C9A8] mb-5">
          Namaz, Hifz aur save ki hui ayatein abhi isi phone par save hoti hain.
          Doosray phone par ye tab dikhega jab Supabase migration chalegi.
        </p>

        {!local.hasAnyData ? (
          <div className="text-center py-4">
            <p className="text-[var(--ink-2)] dark:text-[#D8C9A8] text-sm mb-4">
              Abhi is phone par koi progress save nahi hai. {childName} Namaz ya
              Hifz tracker se shuru karo to yahan nazar aayega.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/prayers" className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 border border-palm-600/20 dark:border-palm-400/30 text-sm font-bold">
                <MoonStar size={16} /> Namaz Tracker
              </Link>
              <Link to="/hifz" className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 border border-palm-600/20 dark:border-palm-400/30 text-sm font-bold">
                <BookMarked size={16} /> Hifz Tracker
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-cream-100 dark:bg-white/[0.03] rounded-2xl p-4">
                <MoonStar className="text-palm-600 dark:text-gold-400 mb-2" size={18} />
                <p className="text-2xl font-black text-palm-950 dark:text-white">
                  {local.prayersToday}<span className="text-sm text-[var(--ink-2)] dark:text-[#D8C9A8]">/{local.prayersPerDayMax}</span>
                </p>
                <p className="text-xs text-[var(--ink-2)] dark:text-[#D8C9A8] font-medium">Aaj ki namazein</p>
              </div>
              <div className="bg-cream-100 dark:bg-white/[0.03] rounded-2xl p-4">
                <MoonStar className="text-palm-600 dark:text-emerald-400 mb-2" size={18} />
                <p className="text-2xl font-black text-palm-950 dark:text-white">
                  {local.prayersLast7Total}<span className="text-sm text-[var(--ink-2)] dark:text-[#D8C9A8]">/{local.prayersLast7Max}</span>
                </p>
                <p className="text-xs text-[var(--ink-2)] dark:text-[#D8C9A8] font-medium">Pichhle 7 din ki namazein</p>
              </div>
              <div className="bg-cream-100 dark:bg-white/[0.03] rounded-2xl p-4">
                <BookMarked className="text-palm-600 dark:text-gold-400 mb-2" size={18} />
                <p className="text-2xl font-black text-palm-950 dark:text-white">
                  {local.hifzMemorized}<span className="text-sm text-[var(--ink-2)] dark:text-[#D8C9A8]">/{local.hifzTotal}</span>
                </p>
                <p className="text-xs text-[var(--ink-2)] dark:text-[#D8C9A8] font-medium">
                  Suratein yaad{local.hifzLearning > 0 ? ` · ${local.hifzLearning} seekh raha hai` : ''}
                </p>
              </div>
              <div className="bg-cream-100 dark:bg-white/[0.03] rounded-2xl p-4">
                <Bookmark className="text-[#8A5A00] dark:text-[#FFC531] mb-2" size={18} />
                <p className="text-2xl font-black text-palm-950 dark:text-white">{local.bookmarksCount}</p>
                <p className="text-xs text-[var(--ink-2)] dark:text-[#D8C9A8] font-medium">Save ki hui ayatein</p>
              </div>
            </div>

            {/* Pichhle 7 din, har din kitni namazein */}
            <div className="flex items-end gap-2 mt-5" aria-label="Pichhle 7 din ki namazein">
              {local.last7Days.map((d) => (
                <div key={d.key} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
                  <span className="text-[10px] font-bold text-[var(--ink-2)] dark:text-[#D8C9A8]">{d.count}/5</span>
                  <div className="w-full bg-palm-900/5 dark:bg-white/5 rounded-t-lg h-14 flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-t-lg ${d.count >= 5 ? 'bg-[#047857]' : d.isToday ? 'bg-gold-400' : 'bg-[var(--green)]'}`}
                      style={{ height: `${Math.max(6, (d.count / local.prayersPerDayMax) * 100)}%` }}
                    />
                  </div>
                  <span className={`text-[10px] font-bold ${d.isToday ? 'text-[#8A5A00] dark:text-gold-400' : 'text-[var(--ink-2)] dark:text-[#D8C9A8]'}`}>
                    {d.isToday ? 'Aaj' : d.weekday}
                  </span>
                </div>
              ))}
            </div>

            {local.revisionDueCount > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-palm-950 dark:text-white">
                  <RotateCcw className="text-[#8A5A00] dark:text-gold-400" size={16} />
                  Aaj dohrana hai:
                </span>
                {local.revisionDue.map((s) => (
                  <Link
                    key={s.number}
                    to="/hifz"
                    className="inline-flex items-center min-h-[36px] px-3 rounded-full bg-gold-400/15 border border-gold-400/40 text-[#8A5A00] dark:text-gold-300 text-xs font-bold"
                  >
                    {s.number}. {s.name}
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {attempts.length === 0 ? (
        <div className="card-surface rounded-[2rem] p-8 text-center">
          <Mic className="text-[var(--ink-2)] dark:text-[#D8C9A8] mx-auto mb-4" size={40} />
          <h2 className="text-palm-950 dark:text-white font-semibold mb-2">No recitation practice yet</h2>
          <p className="text-[var(--ink-2)] dark:text-[#D8C9A8] text-sm">
            When {childName} practises an ayah in the Quran section, graded attempts, scores and
            Tajweed weak spots will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Score trend */}
          <div className="card-surface rounded-[2rem] p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-palm-950 dark:text-white font-semibold flex items-center gap-2">
                <TrendingUp className="text-palm-600 dark:text-emerald-400" size={18} />
                Recitation Score Trend
              </h2>
              {avgScore !== null && (
                <span className="text-xs text-[var(--ink-2)] dark:text-[#D8C9A8]">
                  Average: <span className="text-palm-950 dark:text-white font-bold">{avgScore}%</span>
                </span>
              )}
            </div>
            <div className="flex items-end gap-2 h-32">
              {trend.map((a) => (
                <div key={a.id} className="flex-1 flex flex-col items-center gap-2 min-w-0">
                  <span className="text-[10px] font-bold text-[var(--ink-2)] dark:text-[#D8C9A8]">{a.score}%</span>
                  <div className="w-full bg-palm-900/5 dark:bg-white/5 rounded-t-lg h-24 flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-t-lg ${a.score === 100 ? 'bg-[#047857]' : a.score >= 70 ? 'bg-amber-500' : 'bg-[var(--red)]'}`}
                      style={{ height: `${Math.max(4, a.score)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-[var(--ink-2)] dark:text-[#D8C9A8] truncate">
                    S{a.surah_number}:{a.ayah_number}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Weak spots */}
          {stats.totalMistakes > 0 && (
            <div className="card-surface rounded-[2rem] p-6">
              <h2 className="text-palm-950 dark:text-white font-semibold flex items-center gap-2 mb-1">
                <Target className="text-[var(--red)] dark:text-rose-300" size={18} />
                Tajweed Weak Spots
              </h2>
              <p className="text-xs text-[var(--ink-2)] dark:text-[#D8C9A8] mb-5">
                From {stats.totalMistakes} recorded mistake{stats.totalMistakes === 1 ? '' : 's'} — the rules and letters worth practising together.
              </p>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-2)] dark:text-[#D8C9A8] mb-3">Top issues</h3>
                  <div className="space-y-2">
                    {stats.byIssue.slice(0, 5).map(({ issue, count }) => (
                      <div key={issue} className="flex items-center justify-between bg-cream-100 dark:bg-white/[0.03] rounded-xl px-3 py-2">
                        <span className="text-sm text-slate-700 dark:text-slate-300 truncate font-medium">{issue}</span>
                        <span className="text-xs font-bold text-[var(--red)] dark:text-rose-300">{count}×</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-2)] dark:text-[#D8C9A8] mb-3">Top letters</h3>
                  {stats.byLetter.length > 0 ? (
                    <div className="space-y-2">
                      {stats.byLetter.slice(0, 5).map(({ letter, count }) => (
                        <div key={letter} className="flex items-center justify-between bg-cream-100 dark:bg-white/[0.03] rounded-xl px-3 py-2">
                          <span className="text-lg text-palm-900 dark:text-slate-200 font-quran">{letter}</span>
                          <span className="text-xs font-bold text-[#8A5A00] dark:text-gold-300">{count}×</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[var(--ink-2)] dark:text-[#D8C9A8]">No letter-level detail recorded yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Recent attempts */}
          <div className="card-surface rounded-[2rem] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-palm-950 dark:text-white font-semibold">Recent Attempts</h2>
              <Link to="/recitation-history" className="inline-flex items-center gap-1.5 min-h-[44px] text-xs font-semibold text-[#8A5A00] dark:text-gold-400 hover:text-[#8A5A00]">
                <History size={14} /> Full history
              </Link>
            </div>
            <div className="divide-y divide-palm-900/10 dark:divide-white/5">
              {attempts.slice(0, 5).map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="text-left">
                    <p className="text-palm-950 dark:text-white font-medium text-sm">Surah {a.surah_number} · Ayah {a.ayah_number}</p>
                    <p className="text-xs text-[var(--ink-2)] dark:text-[#D8C9A8] font-medium">
                      {new Date(a.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                      {' · '}{a.correct_words}/{a.total_words} words correct
                      {a.peeked ? ' · peeked' : ''}
                    </p>
                  </div>
                  <span className={`text-lg font-bold ${a.score === 100 ? 'text-[#047857] dark:text-emerald-300' : a.score >= 70 ? 'text-[#8A5A00] dark:text-[#FFC531]' : 'text-[var(--red)] dark:text-rose-300'}`}>
                    {a.score}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
