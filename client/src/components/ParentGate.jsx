import { useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { hasParentPin, isParentUnlocked, markParentUnlocked, verifyParentPin } from '../services/trustPack';

// Gates Parent Dashboard + Settings behind the parent PIN when one is set
// (Phase 14 trust pack). No PIN set = open, exactly as before.
export default function ParentGate({ children }) {
  const [unlocked, setUnlocked] = useState(() => isParentUnlocked());
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  if (!hasParentPin() || unlocked) return children;

  const submit = async (e) => {
    e.preventDefault();
    if (await verifyParentPin(pin)) {
      markParentUnlocked();
      setUnlocked(true);
    } else {
      setError('PIN ghalat hai, dobara koshish karein.');
      setPin('');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <form onSubmit={submit} className="card-surface rounded-[2rem] p-8 text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <LockKeyhole size={40} className="mx-auto text-gold-600 dark:text-gold-400 mb-3" />
        <h1 className="text-2xl font-black text-palm-950 dark:text-white mb-2">Walidain ka PIN</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
          Ye hissa walidain ke liye hai. Apna 4 number ka PIN likhein.
        </p>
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
        {error && <p className="text-sm font-semibold text-rose-600 dark:text-rose-400 mb-4">{error}</p>}
        <button
          type="submit"
          disabled={pin.length !== 4}
          className="inline-flex items-center justify-center min-h-[48px] px-8 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press disabled:opacity-50"
        >
          Kholo
        </button>
      </form>
    </div>
  );
}
