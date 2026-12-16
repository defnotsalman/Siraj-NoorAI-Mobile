import { useEffect, useState } from 'react';
import { CloudDownload, Wifi, WifiOff } from 'lucide-react';
import { downloadOfflinePack, getOfflineStatus } from '../services/offlineCache';

// Offline pack card on Home (Phase 14): download story text/quiz + surah
// list for offline reading, with honest limits (videos, recitation and
// Ask Noor still need internet; Qaida already works offline).
export default function OfflineCard() {
  const [status, setStatus] = useState(getOfflineStatus);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const refresh = () => setStatus(getOfflineStatus());
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    return () => {
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', refresh);
    };
  }, []);

  const download = async () => {
    setBusy(true);
    setMsg('');
    try {
      const r = await downloadOfflinePack((done, total) => setProgress({ done, total }));
      setMsg(`Pack tayyar hai: ${r.details} kahaniyan aur ${r.quizzes} quiz save ho gaye${r.failed ? ` (${r.failed} nahi ho sake)` : ''}.`);
    } catch {
      setMsg('Pack download nahi hua — internet check kar ke dobara koshish karo.');
    } finally {
      setBusy(false);
      setProgress(null);
      setStatus(getOfflineStatus());
    }
  };

  return (
    <div className="h-full">
      <div className="card-surface rounded-[1.75rem] p-6 relative overflow-hidden h-full flex flex-col">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div className="absolute -top-6 -right-6 w-44 h-44 pattern-islamic opacity-70 pointer-events-none" />
        <div className="relative z-10 flex flex-col flex-1">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
            <div className="flex items-center gap-2 text-palm-700 dark:text-gold-300 font-black uppercase tracking-wider text-sm">
              <span className="w-9 h-9 rounded-full bg-gold-400/20 border border-gold-400/40 flex items-center justify-center">
                <CloudDownload size={18} className="text-gold-600 dark:text-gold-400" />
              </span>
              Offline Pack
            </div>
            <span className={`inline-flex items-center gap-1.5 text-sm font-black px-3.5 py-1.5 rounded-full border ${
              status.online
                ? 'bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 border-palm-600/20 dark:border-palm-400/30'
                : 'bg-gold-400/15 text-gold-700 dark:text-gold-300 border-gold-400/40'
            }`}>
              {status.online ? <Wifi size={15} /> : <WifiOff size={15} />}
              {status.online ? 'Internet hai' : 'Offline ho'}
            </span>
          </div>
          <p className="text-slate-600 dark:text-slate-300 text-base font-medium mb-2">
            {status.packAt
              ? `Pack save hai: ${status.details} kahaniyan is phone par hain (${new Date(status.packAt).toLocaleDateString()}).`
              : 'Kahaniyon ka text aur quiz phone par save kar lo, phir baghair internet ke parho.'}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            Offline chalega: kahani parhna, quiz kholna, Qaida, Namaz/Hifz, roz ka mission.
            Internet chahiye: story videos, tilawat check, Ask Noor, quiz submit.
          </p>
          {msg && <p className="text-sm font-semibold text-palm-800 dark:text-palm-100 mb-4">{msg}</p>}
          <button
            type="button"
            onClick={download}
            disabled={busy || !status.online}
            className="inline-flex items-center gap-2 min-h-[48px] mt-auto self-start px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press disabled:opacity-50"
          >
            <CloudDownload size={16} />
            {busy
              ? progress ? `Save ho raha hai… ${progress.done}/${progress.total}` : 'Save ho raha hai…'
              : status.packAt ? 'Pack dobara save karo' : 'Offline pack save karo'}
          </button>
        </div>
      </div>
    </div>
  );
}
