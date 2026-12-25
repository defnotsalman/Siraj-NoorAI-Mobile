import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Play, Check } from 'lucide-react';
import { syncLocalProgress } from '../services/progress';
import { updateUserProfile } from '../services/profile';
import { checkAndUpdateStreak } from '../utils/streak';
import { getTodayMission, MISSION_LOG_EVENT } from '../services/dailyMission';
import { feedback } from '../utils/feedback';
import NoorMascot from './NoorMascot';

// Night Garden Path (Direction 1): Home opens as a place, not a dashboard.
// A sand path, signposts for today's stops, a string of lanterns for the
// streak, Noor standing on the path pointing at the next stop, and ONE
// big thumb action. Stats live in Profile/Journey, not above the fold.
const TASK_LINKS = { dua: '#aaj-ki-dua', qaida: '/qaida', namaz: '/prayers', quiz: '/stories' };
const TASK_SHORT = { dua: 'Dua', qaida: 'Qaida harf', namaz: 'Namaz', quiz: 'Story quiz' };

function LanternString({ streak }) {
  const lit = Math.min(streak, 3);
  return (
    <div className="flex flex-col items-end" aria-label={`${streak} din ki roshni`}>
      <svg width="104" height="44" viewBox="0 0 104 44" aria-hidden="true">
        <path d="M2 4 Q52 22 102 4" fill="none" stroke="#E8D3A2" strokeWidth="2" />
        {[22, 52, 82].map((x, i) => (
          <g key={x}>
            <line x1={x} y1={i === 1 ? 14 : 9} x2={x} y2={i === 1 ? 20 : 15} stroke="#E8D3A2" strokeWidth="2" />
            <path d={`M${x - 8} ${i === 1 ? 20 : 15} h16 l-3 16 h-10 Z`}
              fill={i < lit ? '#FFC531' : '#16403A'} stroke="#10332F" strokeWidth="2" />
          </g>
        ))}
      </svg>
      <span className="rounded-full bg-[#0B2823] px-3 py-1 text-[13px] font-extrabold text-[#FFF6E0]">
        {streak} din ki roshni
      </span>
    </div>
  );
}

function GardenScene() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 390 560"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="390" height="560" fill="#10332F" />
      {[[36,52],[92,30],[150,66],[300,44],[352,90],[210,28],[64,120],[330,150]].map(([x,y],i)=>(
        <path key={i} d={`M${x} ${y-5} L${x+1.6} ${y-1.6} L${x+5} ${y} L${x+1.6} ${y+1.6} L${x} ${y+5} L${x-1.6} ${y+1.6} L${x-5} ${y} L${x-1.6} ${y-1.6} Z`} fill="#FFC531" opacity="0.85"/>
      ))}
      {/* mosque silhouette, lit windows */}
      <g fill="#0B2823">
        <rect x="262" y="196" width="86" height="70" />
        <path d="M262 196 Q305 150 348 196Z" />
        <rect x="344" y="140" width="12" height="126" />
        <path d="M338 142 Q350 118 362 142Z" />
      </g>
      {[[282,222],[306,222],[328,222]].map(([x,y],i)=>(
        <path key={i} d={`M${x} ${y+18} v-12 a6 6 0 0 1 12 0 v12Z`} fill="#FFC531"/>
      ))}
      {/* hills */}
      <path d="M0 300 Q110 240 220 292 T390 282 V560 H0Z" fill="#1B4A3E" />
      <path d="M0 392 Q130 336 250 384 T390 376 V560 H0Z" fill="#22604B" />
      {/* cypress + palm */}
      <path d="M42 392 Q26 320 42 268 Q58 320 42 392Z" fill="#0B2823" />
      <rect x="39" y="388" width="6" height="26" fill="#5B3A24" />
      <path d="M336 470 Q330 420 344 392" stroke="#5B3A24" strokeWidth="7" fill="none" strokeLinecap="round"/>
      {[-52,-26,0,26,52].map((a,i)=>(
        <path key={i} d={`M344 392 Q${344+a} ${368-Math.abs(a)/3} ${344+a*1.7} 392`} stroke="#1B4A3E" strokeWidth="7" fill="none" strokeLinecap="round"/>
      ))}
      {/* winding sand path */}
      <path d="M196 560 C150 500 258 468 214 420 C176 378 150 356 196 318 C226 292 214 272 196 252 L232 252 C252 282 252 306 224 334 C188 370 214 392 250 428 C292 470 196 506 248 560Z" fill="#E8D3A2" />
      {[[120,506],[286,520],[70,470]].map(([x,y],i)=>(
        <g key={i}><circle cx={x} cy={y} r="26" fill="#1B4A3E"/>
        <circle cx={x-10} cy={y-6} r="4" fill="#B5442C"/><circle cx={x+9} cy={y+4} r="4" fill="#FFC531"/>
        <circle cx={x+2} cy={y-13} r="3.5" fill="#E8D3A2"/></g>
      ))}
      {[[96,340],[300,330],[150,430],[322,440]].map(([x,y],i)=>(
        <circle key={i} cx={x} cy={y} r="3" fill="#FFC531"/>
      ))}
    </svg>
  );
}

function Dashboard() {
  const { user, profile, refreshProfile } = useContext(AuthContext);
  const [mission, setMission] = useState(() => getTodayMission());
  useEffect(() => {
    const refresh = () => setMission(getTodayMission());
    window.addEventListener(MISSION_LOG_EVENT, refresh);
    window.addEventListener('focus', refresh);
    return () => { window.removeEventListener(MISSION_LOG_EVENT, refresh); window.removeEventListener('focus', refresh); };
  }, []);
  useEffect(() => {
    if (user && profile) {
      const runSync = async () => {
        await checkAndUpdateStreak(user, profile, refreshProfile);
        const updateFn = async (uid, data) => {
          await updateUserProfile(uid, data);
          if (refreshProfile) refreshProfile();
        };
        await syncLocalProgress(user.id, profile.storiesRead || 0, updateFn);
      };
      runSync();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, profile?.storiesRead]);

  const streak = Math.max(profile?.streak || 0,
    user?.id ? Number(localStorage.getItem(`userStreak_${user.id}`) || 0) : 0);
  const next = mission.tasks.find((t) => !t.done);
  const name = profile?.displayName || 'dost';

  return (
    <section className="surface-night relative overflow-hidden rounded-b-[1.6rem] -mx-4 sm:-mx-6 px-5 pt-4 pb-5">
      <GardenScene />
      <div className="relative z-10">
        <div className="relative">
          <div>
            <p className="font-display text-[15px] font-bold uppercase tracking-wide text-[#FFC531]">Assalamu alaikum!</p>
            <h1 className="font-display text-[33px] leading-[1.05] font-extrabold text-[#FFF6E0]">
              Aaj ka safar,<br />{name}?
            </h1>
            <p className="mt-2 max-w-[215px] text-[16px] font-bold text-[#E8D3A2]">
              Path par {mission.total} qadam. Noor tumhara intezaar kar raha hai.
            </p>
          </div>
          <div className="absolute right-0 top-0"><LanternString streak={streak} /></div>
        </div>

        <div className="mt-2 flex items-end gap-2">
          <p className="signpost max-w-[215px] px-4 py-3 text-[16px] font-extrabold">
            {mission.complete
              ? 'MashAllah! Aaj ka safar mukammal.'
              : `Chalo! Pehle ${TASK_SHORT[next.id]} karte hain.`}
          </p>
          <NoorMascot state={mission.complete ? 'celebrate' : 'point'} size={104} label="" />
        </div>

        <ol className="mt-3 flex flex-col gap-2.5" aria-label="Aaj ke qadam">
          {mission.tasks.map((task, i) => {
            const isNext = next?.id === task.id;
            const cls = `signpost flex items-center gap-3 px-4 py-2 min-h-[48px] ${isNext ? 'signpost-next' : ''} ${i % 2 ? 'ml-10' : 'mr-10'}`;
            const inner = (<>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-lg font-extrabold ${
                task.done ? 'bg-[#1F6B4A] text-white' : isNext ? 'bg-[#F5A623] text-[#10332F]' : 'bg-[#F3E5C8] text-[#10332F]'}`}>
                {task.done ? <Check size={20} strokeWidth={3} /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className={`block truncate text-[17px] font-extrabold ${task.done ? 'line-through decoration-[#B5442C] decoration-[3px]' : ''}`}>{task.label}</span>
                <span className="block text-[14px] font-bold text-[var(--ink-2)]">
                  {task.done ? 'ho gaya' : isNext ? 'agli manzil' : 'baad mein'}
                </span>
              </span>
            </>);
            return (
              <li key={task.id}>
                {task.id === 'dua'
                  ? <a href={TASK_LINKS.dua} className={cls} onClick={() => feedback.tap()}>{inner}</a>
                  : <Link to={TASK_LINKS[task.id]} className={cls} onClick={() => feedback.tap()}>{inner}</Link>}
              </li>
            );
          })}
        </ol>

        {next && next.id !== 'dua' ? (
          <Link to={TASK_LINKS[next.id]} onClick={() => feedback.tap()}
            className="btn-press big-thumb mt-4 flex items-center gap-3 bg-[#F5A623] px-5 py-3 text-[#10332F]">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#10332F] text-[#FFC531]">
              <Play size={24} fill="currentColor" />
            </span>
            <span>Safar shuru karo
              <span className="block text-[15px] font-bold">{next.label}</span>
            </span>
          </Link>
        ) : (
          <a href="#aaj-ki-dua" onClick={() => feedback.tap()}
            className="btn-press big-thumb mt-4 flex items-center gap-3 bg-[#F5A623] px-5 py-3 text-[#10332F]">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#10332F] text-[#FFC531]">
              <Play size={24} fill="currentColor" />
            </span>
            <span>{mission.complete ? 'Dua phir parho' : 'Safar shuru karo'}
              <span className="block text-[15px] font-bold">Aaj ki dua</span>
            </span>
          </a>
        )}
      </div>
    </section>
  );
}
export default Dashboard;
