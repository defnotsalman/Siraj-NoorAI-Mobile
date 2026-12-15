import { useEffect, useState } from 'react';
import { MoonStar } from 'lucide-react';
import {
  TRUST_EVENT,
  addBonusMin,
  addUsageSec,
  getBonusMin,
  getTimeLimitMin,
  getUsageSec,
  hasParentPin,
  isLimitReached,
  verifyParentPin,
} from '../services/trustPack';

// Daily time-limit guard (Phase 14 trust pack). Counts active seconds while
// the app is visible; at the parent-set limit a gentle lock screen appears.
// A parent enters the PIN to grant +30 minutes for today. No limit set =
// completely inert.
export default function UsageGuard() {
  const [locked, setLocked] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const check = () => {
      const limitMin = getTimeLimitMin();
      setLocked(isLimitReached({ limitMin, usageSec: getUsageSec(), bonusMin: getBonusMin() }));
    };
    check();
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (!getTimeLimitMin()) return;
      addUsageSec(15);
      check();
    }, 15000);
    window.addEventListener(TRUST_EVENT, check);
    return () => {
      clearInterval(timer);
      window.removeEventListener(TRUST_EVENT, check);
    };
  }, []);

  if (!locked) return null;

  const unlock = async (e) => {
    e.preventDefault();
    if (!hasParentPin() || (await verifyParentPin(pin))) {
      addBonusMin(30);
      setPin('');
      setError('');
      setLocked(false);
    } else {
      setError('PIN ghalat hai.');
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-palm-950/95 backdrop-blur-sm flex items-center justify-center px-4">
      <form onSubmit={unlock} className="card-surface rounded-[2rem] p-8 max-w-md w-full text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <MoonStar size={44} className="mx-auto text-gold-500 mb-3" />
        <h2 className="text-2xl font-black text-palm-950 dark:text-white mb-2">Aaj ka waqt pura ho gaya</h2>
        <p className="text-slate-600 dark:text-slate-300 mb-6">
          MashAllah, aaj bohat seekha! Ab aankhon ko araam do, kal phir khelein ge.
        </p>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
          Walidain ke liye — 30 minute aur dein
        </p>
        {hasParentPin() && (
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            className="w-40 mx-auto block text-center text-3xl font-black tracking-[0.5em] rounded-2xl border border-gold-400/50 bg-white/70 dark:bg-white/5 text-palm-950 dark:text-white py-3 mb-4"
            aria-label="Parent PIN"
          />
        )}
        {error && <p className="text-sm font-semibold text-rose-600 dark:text-rose-400 mb-4">{error}</p>}
        <button
          type="submit"
          disabled={hasParentPin() && pin.length !== 4}
          className="inline-flex items-center justify-center min-h-[48px] px-8 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press disabled:opacity-50"
        >
          30 minute aur
        </button>
      </form>
    </div>
  );
}
