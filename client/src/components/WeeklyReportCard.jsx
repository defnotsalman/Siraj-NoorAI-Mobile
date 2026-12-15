import { useEffect, useState } from 'react';
import { Award, MessageCircle, Printer } from 'lucide-react';
import { dateKey, getPrayerLog, PRAYER_LOG_EVENT } from '../services/prayerLog';
import { getHifzLog, HIFZ_LOG_EVENT } from '../services/hifzLog';
import { getQaidaLog, QAIDA_LOG_EVENT } from '../services/qaidaLog';
import { getMissionLog, MISSION_LOG_EVENT } from '../services/dailyMission';
import { buildWeeklyReport, weeklyReportText, whatsAppShareUrl } from '../services/weeklyReport';

// Weekly parent report card (Phase 14): last-7-days summary from on-device
// logs, WhatsApp share link the parent taps themselves (nothing auto-sent,
// no number collected), and a printable certificate when weekly goals met.
export default function WeeklyReportCard({ childName, xp = 0, streak = 0 }) {
  const read = () =>
    buildWeeklyReport({
      todayKey: dateKey(),
      prayerLog: getPrayerLog(),
      missionLog: getMissionLog(),
      qaidaLog: getQaidaLog(),
      hifzLog: getHifzLog(),
      xp,
      streak,
    });
  const [report, setReport] = useState(read);

  useEffect(() => {
    const refresh = () => setReport(read());
    refresh();
    const events = [PRAYER_LOG_EVENT, HIFZ_LOG_EVENT, QAIDA_LOG_EVENT, MISSION_LOG_EVENT, 'focus'];
    events.forEach((e) => window.addEventListener(e, refresh));
    return () => events.forEach((e) => window.removeEventListener(e, refresh));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [xp, streak]);

  const stats = [
    { label: 'Namazain', value: `${report.namaz}/${report.namazMax}` },
    { label: 'Mission din', value: `${report.missionDays}/7` },
    { label: 'Naye haroof', value: report.qaidaNew },
    { label: 'Hifz suratain', value: report.hifzMemorized },
    { label: 'XP', value: report.xp },
    { label: 'Streak', value: `${report.streak} din` },
  ];

  return (
    <div className="card-surface rounded-[2rem] p-6 mb-6 relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
      <h2 className="text-palm-950 dark:text-white font-semibold flex items-center gap-2 mb-1">
        <Award className="text-palm-600 dark:text-gold-500" size={18} />
        Haftawar report
      </h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
        Pichlay 7 din ({report.fromKey} se {report.toKey}) — is phone par save progress se bani hai.
      </p>

      <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-palm-600/5 dark:bg-palm-400/10 border border-palm-600/15 dark:border-palm-400/20 px-3 py-3 text-center">
            <p className="text-lg font-black text-palm-900 dark:text-white">{s.value}</p>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{s.label}</p>
          </div>
        ))}
      </div>

      <ul className="space-y-2 mb-5">
        {report.goals.map((g) => (
          <li key={g.id} className="flex items-center gap-3 text-sm">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
              g.met ? 'bg-palm-600 text-white' : 'bg-gold-400/20 text-gold-700 dark:text-gold-300 border border-gold-400/40'
            }`}>
              {g.met ? '✓' : '•'}
            </span>
            <span className="flex-1 font-semibold text-slate-700 dark:text-slate-200">{g.label}</span>
            <span className="font-bold text-slate-500 dark:text-slate-400">{g.value}/{g.target} {g.unit}</span>
          </li>
        ))}
      </ul>

      {report.certificateEarned ? (
        <div id="weekly-certificate" className="rounded-[1.5rem] border-2 border-gold-400/70 bg-gradient-to-br from-gold-100/80 to-white dark:from-gold-400/10 dark:to-palm-900/40 p-6 text-center mb-5">
          <Award size={40} className="mx-auto text-gold-600 dark:text-gold-400 mb-2" />
          <p className="text-xs font-black uppercase tracking-[0.2em] text-gold-700 dark:text-gold-300">SIRAAJ Certificate</p>
          <p className="text-2xl font-black text-palm-950 dark:text-white my-2">MashAllah, {childName}!</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Is haftay ke saaray goals pure hue — {report.namaz} namazain, {report.missionDays} mission din,
            {' '}{report.qaidaNew} naye haroof. Allah tumhein aur kamyabi de.
          </p>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-3">{report.fromKey} — {report.toKey}</p>
        </div>
      ) : (
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-5">
          Saaray goals pure hon to yahan {childName} ka haftawar certificate bane ga ({report.goalsMet}/3 goals pure).
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <a
          href={whatsAppShareUrl(weeklyReportText(report, childName))}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press"
        >
          <MessageCircle size={16} /> WhatsApp par share karo
        </a>
        {report.certificateEarned && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full border border-gold-400/60 text-gold-700 dark:text-gold-300 font-bold text-sm btn-press"
          >
            <Printer size={16} /> Certificate print karo
          </button>
        )}
      </div>
      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-3">
        Share dabane par WhatsApp khule ga aur aap khud chat chunein ge — app kuch bhi khud nahi bhejti, koi number save nahi hota.
      </p>
    </div>
  );
}
