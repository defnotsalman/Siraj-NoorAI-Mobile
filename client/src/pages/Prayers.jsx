import { useContext, useEffect, useState } from 'react';
import { Check, Sunrise, Sun, CloudSun, Sunset, MoonStar, Star } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { updateUserProfile } from '../services/profile';
import {
  PRAYERS,
  PRAYER_LOG_EVENT,
  dateKey,
  getDayPrayers,
  getLast7Days,
  togglePrayer,
  encouragementFor,
} from '../services/prayerLog';
import NoorMascot from '../components/NoorMascot';
import { Stagger, CountUp, ProgressRing, celebrateStars } from '../components/motion';

// ─────────────────────────────────────────────────────────────────────────────
// Prayers — kids' Namaz tracker (Phase 8). Five big tappable cards for
// TODAY; data lives in localStorage (services/prayerLog.js) so it works
// with no new Supabase table. Checking a prayer awards +2 XP the first
// time that prayer is checked that day, following the app's existing XP
// pattern (localStorage `userXp_<id>` mirror + updateUserProfile, see
// pages/Quiz.jsx). Un-checking never removes XP — kids correct mistakes,
// they don't get punished for them.
// ─────────────────────────────────────────────────────────────────────────────

const PRAYER_ICONS = {
  Fajr: Sunrise,
  Dhuhr: Sun,
  Asr: CloudSun,
  Maghrib: Sunset,
  Isha: MoonStar,
};

const XP_PER_PRAYER = 2;

export default function Prayers() {
  const { user, profile, refreshProfile } = useContext(AuthContext);
  const [todayDone, setTodayDone] = useState(() => getDayPrayers());
  const [week, setWeek] = useState(() => getLast7Days());
  const [justAwarded, setJustAwarded] = useState(false);

  const refresh = () => {
    setTodayDone(getDayPrayers());
    setWeek(getLast7Days());
  };

  useEffect(() => {
    window.addEventListener(PRAYER_LOG_EVENT, refresh);
    return () => window.removeEventListener(PRAYER_LOG_EVENT, refresh);
  }, []);

  const awardXp = () => {
    if (!user?.id) return;
    const currentXp = Math.max(profile?.xp || 0, Number(localStorage.getItem(`userXp_${user.id}`) || 0));
    const newXp = currentXp + XP_PER_PRAYER;
    try {
      localStorage.setItem(`userXp_${user.id}`, newXp.toString());
    } catch {
      /* best-effort mirror */
    }
    updateUserProfile(user.id, { xp: newXp })
      .then(() => {
        if (refreshProfile) refreshProfile();
      })
      .catch((err) => console.error('Failed to save prayer XP', err));
    setJustAwarded(true);
    setTimeout(() => setJustAwarded(false), 2500);
  };

  const handleToggle = (prayerId) => {
    const { done, firstTime } = togglePrayer(prayerId, dateKey());
    if (done && firstTime) awardXp();
    if (done && todayDone.length === 4) celebrateStars();
  };

  const count = todayDone.length;

  return (
    <div className="max-w-7xl mx-auto px-4 pt-8 md:pt-12 pb-16">
      {/* Header */}
      <div className="text-center mb-8">
        <NoorMascot state={count === 5 ? 'celebrate' : 'happy'} size={104} className="mx-auto mb-3" />
        <span className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-gold-700 dark:text-gold-300 bg-gold-400/15 border border-gold-400/40 px-3 py-1 rounded-full mb-3">
          <MoonStar size={14} /> Namaz Tracker
        </span>
        <h1 className="text-4xl md:text-5xl font-black font-display text-palm-950 dark:text-white mb-2">
          Meri Namazain 🕌
        </h1>
        <p className="text-slate-600 dark:text-slate-300 text-base md:text-lg font-medium">
          Jo namaz parh li, us par tap karo — har namaz par <Star size={15} className="inline text-gold-500 -mt-0.5" /> {XP_PER_PRAYER} XP!
        </p>
      </div>

      {/* Today's progress */}
      <div className="card-surface rounded-[2rem] p-6 md:p-8 relative overflow-hidden mb-6">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
          <h2 className="text-xl md:text-2xl font-black font-display text-palm-950 dark:text-white">
            Aaj ki Namazain
          </h2>
          <span className="text-sm font-black bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-4 py-1.5 rounded-full border border-palm-600/20 dark:border-palm-400/30">
            <CountUp value={count} /> of 5
          </span>
          <ProgressRing value={count} max={5} size={60} />
        </div>

        <div className="w-full bg-palm-600/10 dark:bg-white/10 h-4 rounded-full overflow-hidden mb-5">
          <div
            className="bg-gradient-to-r from-palm-500 to-palm-600 h-full rounded-full transition-all duration-500"
            style={{ width: `${(count / 5) * 100}%` }}
          />
        </div>

        <p className="text-gold-700 dark:text-gold-300 font-semibold text-base md:text-lg mb-6 bg-gold-100/70 dark:bg-gold-400/10 border border-gold-400/30 rounded-2xl px-4 py-3">
          {encouragementFor(count)}
        </p>

        {justAwarded && (
          <p className="text-center text-palm-700 dark:text-palm-300 font-black text-sm mb-4 animate-fade-in-up">
            ⭐ +{XP_PER_PRAYER} XP milay! Shabash!
          </p>
        )}

        <Stagger itemClassName="h-full" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PRAYERS.map((prayer) => {
            const Icon = PRAYER_ICONS[prayer.id];
            const done = todayDone.includes(prayer.id);
            return (
              <button
                key={prayer.id}
                onClick={() => handleToggle(prayer.id)}
                aria-pressed={done}
                className={`flex items-center gap-4 min-h-[84px] rounded-3xl px-5 py-4 text-left border-2 transition-all btn-press cursor-pointer ${
                  done
                    ? 'bg-gradient-to-br from-palm-600 to-palm-500 border-gold-400/70 text-white shadow-palm-glow'
                    : 'bg-cream-100 dark:bg-white/5 border-palm-600/15 dark:border-white/10 text-palm-950 dark:text-white hover:border-palm-500/50'
                }`}
              >
                <span
                  className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center ${
                    done ? 'bg-white/15 text-gold-300' : 'bg-palm-600/10 dark:bg-white/10 text-palm-600 dark:text-gold-300'
                  }`}
                >
                  <Icon size={26} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-xl font-black font-display leading-tight">{prayer.name}</span>
                  <span className={`block text-sm font-medium ${done ? 'text-palm-50/85' : 'text-slate-500 dark:text-slate-400'}`}>
                    {prayer.hint}
                  </span>
                </span>
                <span
                  className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center border-2 ${
                    done
                      ? 'bg-gold-400 border-gold-300 text-palm-950'
                      : 'border-slate-300 dark:border-white/25 text-transparent'
                  }`}
                >
                  <Check size={24} strokeWidth={3.5} />
                </span>
              </button>
            );
          })}
        </Stagger>
      </div>

      {/* Weekly view */}
      <div className="card-surface rounded-[2rem] p-6 md:p-8 relative overflow-hidden">
        <h2 className="text-xl md:text-2xl font-black font-display text-palm-950 dark:text-white mb-1">
          Mera Hafta 📅
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-5">
          Pichlay 7 din — har din kitni namazain parheen.
        </p>
        <div className="grid grid-cols-7 gap-2 md:gap-3">
          {week.map((day) => (
            <div
              key={day.key}
              className={`rounded-3xl px-1 py-3 md:py-4 text-center border ${
                day.isToday
                  ? 'border-gold-400/70 bg-gold-100/60 dark:bg-gold-400/10'
                  : 'border-palm-600/10 dark:border-white/10 bg-cream-100/60 dark:bg-white/5'
              }`}
            >
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {day.weekday}
              </div>
              <div className="text-lg md:text-xl font-black text-palm-950 dark:text-white leading-tight">
                {day.dayOfMonth}
              </div>
              <div className="flex justify-center gap-1 my-2 flex-wrap">
                {PRAYERS.map((p) => (
                  <span
                    key={p.id}
                    className={`w-2 h-2 md:w-2.5 md:h-2.5 rounded-full ${
                      getDayPrayers(day.key).includes(p.id)
                        ? 'bg-palm-500 dark:bg-gold-400'
                        : 'bg-slate-300 dark:bg-white/15'
                    }`}
                  />
                ))}
              </div>
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {day.count}/5
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
