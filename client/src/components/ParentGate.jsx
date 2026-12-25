import { useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { hasParentPin, isParentUnlocked, markParentUnlocked, setParentPin, verifyParentPin } from '../services/trustPack';
import NoorMascot from './NoorMascot';

// Parent gate is ON by default: with no PIN set, the first visit asks a
// parent to create one instead of opening Parent/Settings to the child.
export default function ParentGate({ children }) {
  const [unlocked, setUnlocked] = useState(() => isParentUnlocked() && hasParentPin());
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const creating = !hasParentPin();

  if (unlocked) return children;

  const submit = async (e) => {
    e.preventDefault();
    if (creating) {
      if (pin.length !== 4) { setError('PIN 4 number ka rakhein.'); return; }
      if (pin !== confirm) { setError('Dono PIN aik jaise nahi hain.'); setConfirm(''); return; }
      await setParentPin(pin);
      markParentUnlocked();
      setUnlocked(true);
      return;
    }
    if (await verifyParentPin(pin)) {
      markParentUnlocked();
      setUnlocked(true);
    } else {
      setError('PIN ghalat hai, dobara koshish karein.');
      setPin('');
    }
  };

  const inputCls = "w-44 mx-auto block text-center text-3xl font-black tracking-[0.5em] rounded-[1rem] border-2 border-[#C8A86B] bg-[#FFFDF4] text-[#2E2118] py-3 mb-4";
  return (
    <div className="surface-paper-plain min-h-[80vh] px-4 py-12">
      <form onSubmit={submit} className="surface-paper mx-auto max-w-md rounded-[1.1rem] p-8 text-center">
        <NoorMascot state="idle" size={72} className="mx-auto mb-2" label="" />
        <LockKeyhole size={30} className="mx-auto mb-2 text-[#B5442C]" />
        <h1 className="font-paper text-[28px] font-black text-[#2E2118]">
          {creating ? 'Walidain ka PIN banayein' : 'Walidain ka PIN'}
        </h1>
        <p className="mb-6 mt-1 text-[15px] font-bold text-[#6B5B4A]">
          {creating
            ? 'Ye hissa sirf walidain ke liye hai. 4 number ka PIN chunein — Parent safha aur Settings isi se khulein ge.'
            : 'Ye hissa walidain ke liye hai. Apna 4 number ka PIN likhein.'}
        </p>
        <input type="password" inputMode="numeric" autoComplete="off" maxLength={4}
          value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          className={inputCls} aria-label="Parent PIN" placeholder="PIN" />
        {creating && (
          <input type="password" inputMode="numeric" autoComplete="off" maxLength={4}
            value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ''))}
            className={inputCls} aria-label="PIN dobara likhein" placeholder="phir PIN" />
        )}
        {error && <p className="mb-4 text-[15px] font-extrabold text-[#B5442C]">{error}</p>}
        <button type="submit" disabled={pin.length !== 4 || (creating && confirm.length !== 4)}
          className="btn-press big-thumb w-full bg-[#1F6B4A] px-8 py-3 text-white disabled:opacity-50">
          {creating ? 'PIN laga kar kholo' : 'Kholo'}
        </button>
      </form>
    </div>
  );
}
