import { useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import NoorMascot from './NoorMascot';
import { CountUp, celebrateStars } from './motion';
import { BookOpenCheck, Check, Flame, HeartHandshake, MoonStar, Snowflake, Sparkles, Trophy } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { updateUserProfile } from '../services/profile';
import { PRAYER_LOG_EVENT, dateKey } from '../services/prayerLog';
import { QAIDA_LOG_EVENT } from '../services/qaidaLog';
import {
  MISSION_LOG_EVENT,
  MISSION_XP,
  claimTodayMissionXp,
  getTodayMission,
  markDuaRead,
} from '../services/dailyMission';
import { STREAK_EVENT, getStreakFreezeState } from '../utils/streak';

// ─────────────────────────────────────────────────────────────────────────────
// DailyMission — "Aaj ki fehrist" card on Home (Phase 14). Four short tasks
// auto-complete from real same-day on-device signals (see
// services/dailyMission.js); tapping a task goes to that feature. Completing
// all 4 awards +10 XP once per day. Also shows the streak + freeze state.
// ─────────────────────────────────────────────────────────────────────────────

const TASK_ICONS = { dua: HeartHandshake, qaida: BookOpenCheck, namaz: MoonStar, quiz: Sparkles };
const TASK_LINKS = { qaida: '/qaida', namaz: '/prayers', quiz: '/stories' };

export default function DailyMission() {
  const { user, profile, refreshProfile } = useContext(AuthContext);
  const [mission, setMission] = useState(() => getTodayMission());
  const [freeze, setFreeze] = useState(() => getStreakFreezeState(user?.id));
  const celebratedRef = useRef(false);

  const streak = Math.max(
    profile?.streak || 0,
    user?.id ? Number(localStorage.getItem(`userStreak_${user.id}`) || 0) : 0
  );
  const freezeSavedToday = freeze.freezeUsedDate === dateKey();

  useEffect(() => {
    const refresh = () => {
      setMission(getTodayMission());
      setFreeze(getStreakFreezeState(user?.id));
    };
    refresh();
    const events = [MISSION_LOG_EVENT, PRAYER_LOG_EVENT, QAIDA_LOG_EVENT, STREAK_EVENT, 'focus'];
    events.forEach((e) => window.addEventListener(e, refresh));
    return () => events.forEach((e) => window.removeEventListener(e, refresh));
  }, [user?.id]);

  // Award the once-a-day XP + celebrate the moment the mission completes.
  useEffect(() => {
    if (!mission.complete || !user?.id) return;
    const xp = claimTodayMissionXp();
    if (xp > 0) {
      const currentXp = Math.max(profile?.xp || 0, Number(localStorage.getItem(`userXp_${user.id}`) || 0));
      const newXp = currentXp + xp;
      try {
        localStorage.setItem(`userXp_${user.id}`, newXp.toString());
      } catch {
        /* best-effort mirror */
      }
      updateUserProfile(user.id, { xp: newXp })
        .then(() => refreshProfile?.())
        .catch(() => {});
    }
    if (!celebratedRef.current) {
      celebratedRef.current = true;
      if (xp > 0) {
        celebrateStars();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mission.complete, user?.id]);

  const readDua = () => {
    document.getElementById('aaj-ki-dua')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    markDuaRead();
  };

  const ringR = 30;
  const ringC = 2 * Math.PI * ringR;

  return (
    <div className="h-full">
      <div className="surface-paper rounded-[1.1rem] p-6 relative h-full flex flex-col">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-transparent" />
        
        <div className="relative z-10">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
            <div className="flex items-center gap-2 font-paper text-[#2E2118] font-black uppercase tracking-wider text-lg">
              <span className="w-9 h-9 rounded-full bg-gold-400/20 border border-gold-400/40 flex items-center justify-center">
                <Sparkles size={18} className="text-[#8A5A00]" />
              </span>
              <NoorMascot state={mission.complete ? 'celebrate' : 'idle'} size={48} className="shrink-0" />
              Aaj ki fehrist
              <span className="text-[10px] bg-palm-600/10 text-palm-700 px-2.5 py-0.5 rounded-full border border-palm-600/20 normal-case tracking-normal font-bold">
                Roz ka mission
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {streak > 0 && (
                <span className="inline-flex items-center gap-1.5 text-sm font-black bg-gold-400/15 text-[#8A5A00] px-3.5 py-1.5 rounded-full border border-gold-400/40">
                  <Flame size={15} /> <CountUp value={streak} /> din ki streak
                </span>
              )}
              <span
                className="inline-flex items-center gap-1.5 text-sm font-black bg-palm-600/10 text-palm-700 px-3.5 py-1.5 rounded-full border border-palm-600/20"
                title="Ek din miss ho jaye to freeze tumhari streak bacha leti hai. Har 7 din ki streak par freeze wapas mil jati hai."
              >
                <Snowflake size={15} /> Freeze: {freeze.freezes > 0 ? 'tayyar hai' : 'khatam'}
              </span>
            </div>
          </div>

          {freezeSavedToday && (
            <p className="mb-4 flex items-start gap-2 text-sm md:text-base font-semibold text-palm-800 bg-palm-600/10 border border-palm-600/25 rounded-2xl px-4 py-3">
              <Snowflake size={18} className="shrink-0 mt-0.5 text-palm-600" />
              <span>Kal ka din miss ho gaya tha, lekin freeze ne tumhari streak bacha li. Aaj mission pura karo, streak chalti rahe gi.</span>
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-5 sm:items-center">
            <div className="relative w-[84px] h-[84px] shrink-0 mx-auto sm:mx-0">
              <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90">
                <circle cx="42" cy="42" r={ringR} fill="none" strokeWidth="9" className="stroke-palm-600/15 dark:stroke-white/10" />
                <circle
                  cx="42" cy="42" r={ringR} fill="none" strokeWidth="9" strokeLinecap="round"
                  className="stroke-gold-500 transition-all duration-700"
                  strokeDasharray={ringC}
                  strokeDashoffset={ringC - (mission.doneCount / mission.total) * ringC}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-black text-palm-800 leading-none">
                  {mission.doneCount}/{mission.total}
                </span>
                <span className="text-[10px] font-bold text-[#6B5B4A]">ho gaya</span>
              </div>
            </div>

            <ul className="flex-1 space-y-2.5">
              {mission.tasks.map((task) => {
                const Icon = TASK_ICONS[task.id];
                const row = (
                  <>
                    <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
                      task.done
                        ? 'bg-[var(--green)] border-palm-600 text-white'
                        : 'bg-gold-400/15 border-gold-400/40 text-[#8A5A00]'
                    }`}>
                      {task.done ? <Check size={18} /> : <Icon size={17} />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className={`block font-bold text-base ${task.done ? 'text-palm-700 line-through decoration-gold-500 decoration-2' : 'text-slate-800'}`}>
                        {task.label}
                      </span>
                      <span className="block text-sm text-[#6B5B4A]">{task.hint}</span>
                    </span>
                    {!task.done && task.id === 'dua' && (
                      <span className="shrink-0 text-xs font-black px-3 py-1.5 rounded-full bg-[var(--green)] text-white">Parh liya</span>
                    )}
                  </>
                );
                const cls = 'flex items-center gap-3 w-full text-left rounded-2xl px-3.5 py-2.5 border transition-colors ' +
                  (task.done
                    ? 'bg-palm-600/5 border-palm-600/20'
                    : 'bg-white/60 border-gold-400/30 hover:border-gold-400/60 btn-press');
                return (
                  <li key={task.id}>
                    {task.id === 'dua' ? (
                      <button type="button" onClick={task.done ? undefined : readDua} className={cls} aria-label={task.label}>
                        {row}
                      </button>
                    ) : (
                      <Link to={TASK_LINKS[task.id]} className={cls} aria-label={task.label}>
                        {row}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {mission.complete ? (
            <p className="mt-5 flex items-center gap-2.5 text-base md:text-lg font-black text-palm-800 bg-gold-100/80 border border-gold-400/40 rounded-2xl px-4 py-3">
              <Trophy size={22} className="shrink-0 text-[#8A5A00]" />
              MashAllah! Aaj ka mission mukammal — +{MISSION_XP} XP mil gaye. Kal phir milte hain.
            </p>
          ) : (
            <p className="mt-5 text-sm md:text-base font-semibold text-[#5B4A38]">
              Charon kaam pure karo aur <span className="text-[#8A5A00] font-black">+{MISSION_XP} XP</span> jeeto. Sirf 5 minute lagte hain.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
