import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock3, LockKeyhole, MoonStar, RefreshCw, Settings as SettingsIcon, Volume2 } from 'lucide-react';
import { BUNDLE_VERSION } from '../version';
import { checkForOtaUpdate, getOtaStatus } from '../services/otaUpdate';
import ParentGate from '../components/ParentGate';
import NoorMascot from '../components/NoorMascot';
import {
  getQaidaAutoplay,
  getTimeLimitMin,
  hasParentPin,
  isValidPin,
  removeParentPin,
  setParentPin,
  setQaidaAutoplay,
  setTimeLimitMin,
  verifyParentPin,
} from '../services/trustPack';

// Settings (Phase 14 trust pack): parent PIN, daily time limit, Qaida
// autoplay sound, bedtime mode entry. The app has no background music or
// sound effects, so there is no music toggle — only the letter autoplay
// sound parents actually hear. Gated by the PIN once one is set.
function SettingsInner() {
  const [pinSet, setPinSet] = useState(hasParentPin());
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [msg, setMsg] = useState('');
  const [limit, setLimit] = useState(getTimeLimitMin());
  const [autoplay, setAutoplay] = useState(getQaidaAutoplay());
  const [ota, setOta] = useState(getOtaStatus());
  const [checking, setChecking] = useState(false);

  const checkUpdate = async () => {
    setChecking(true);
    try {
      const result = await checkForOtaUpdate();
      setOta(result || getOtaStatus());
    } finally {
      setChecking(false);
    }
  };

  const savePin = async () => {
    setMsg('');
    if (!isValidPin(newPin)) { setMsg('PIN 4 number ka hona chahiye.'); return; }
    if (pinSet && !(await verifyParentPin(currentPin))) { setMsg('Purana PIN ghalat hai.'); return; }
    await setParentPin(newPin);
    setPinSet(true);
    setCurrentPin('');
    setNewPin('');
    setMsg('PIN save ho gaya. Parent Dashboard aur Settings ab PIN se khulein ge.');
  };

  const clearPin = async () => {
    setMsg('');
    if (!(await verifyParentPin(currentPin))) { setMsg('PIN ghalat hai, PIN nahi hataya gaya.'); return; }
    removeParentPin();
    setPinSet(false);
    setCurrentPin('');
    setMsg('PIN hata diya gaya.');
  };

  const changeLimit = (min) => {
    if (min > 0 && !pinSet) {
      setMsg('Waqt ki had lagane se pehle walidain ka PIN lagayein, taake bacha khud had na barha sake.');
      return;
    }
    setLimit(min);
    setTimeLimitMin(min);
    setMsg(min ? `Roz ki had ${min} minute lag gayi.` : 'Waqt ki had band kar di gayi.');
  };

  const pinInputCls = 'w-36 text-center text-2xl font-black tracking-[0.4em] rounded-2xl border border-gold-400/50 bg-white/70 dark:bg-white/5 text-palm-950 dark:text-white py-2.5';
  const sectionCls = 'card-surface rounded-[2rem] p-6 mb-5 relative overflow-hidden';
  const headCls = 'text-palm-950 dark:text-white font-bold flex items-center gap-2 mb-1';
  const subCls = 'text-sm text-slate-600 dark:text-slate-300 mb-4';
  const goldBar = <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-black text-palm-950 dark:text-white mb-2 flex items-center gap-3">
        <NoorMascot state="idle" size={60} className="shrink-0" />
        <SettingsIcon className="text-gold-500" /> Settings
      </h1>
      <p className="text-slate-600 dark:text-slate-300 mb-6">Walidain ke controls — sab kuch isi phone par save hota hai.</p>
      {msg && (
        <p className="mb-5 text-sm font-semibold text-palm-800 dark:text-palm-100 bg-palm-600/10 dark:bg-palm-400/10 border border-palm-600/25 dark:border-palm-400/30 rounded-2xl px-4 py-3">{msg}</p>
      )}

      <section className={sectionCls}>
        {goldBar}
        <h2 className={headCls}><LockKeyhole size={18} className="text-gold-600 dark:text-gold-400" /> Walidain ka PIN</h2>
        <p className={subCls}>
          {pinSet
            ? 'PIN laga hua hai. Parent Dashboard aur Settings PIN se khulte hain.'
            : 'PIN lagayein taake Parent Dashboard aur Settings sirf walidain khol sakein.'}
        </p>
        <div className="flex flex-wrap items-end gap-3">
          {pinSet && (
            <label className="block">
              <span className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">Purana PIN</span>
              <input type="password" inputMode="numeric" maxLength={4} value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))} className={pinInputCls} aria-label="Purana PIN" />
            </label>
          )}
          <label className="block">
            <span className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">{pinSet ? 'Naya PIN' : 'PIN chunein'}</span>
            <input type="password" inputMode="numeric" maxLength={4} value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} className={pinInputCls} aria-label="Naya PIN" />
          </label>
          <button type="button" onClick={savePin}
            className="inline-flex items-center min-h-[48px] px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press">
            PIN save karo
          </button>
          {pinSet && (
            <button type="button" onClick={clearPin}
              className="inline-flex items-center min-h-[48px] px-6 py-2.5 rounded-full border border-rose-400/60 text-rose-600 dark:text-rose-400 font-bold text-sm btn-press">
              PIN hatao
            </button>
          )}
        </div>
      </section>

      <section className={sectionCls}>
        {goldBar}
        <h2 className={headCls}><Clock3 size={18} className="text-gold-600 dark:text-gold-400" /> Roz ke waqt ki had</h2>
        <p className={subCls}>Had puri honay par naram si lock screen aye gi. Walidain PIN se 30 minute aur de sakte hain.</p>
        <div className="flex flex-wrap gap-2.5">
          {[0, 30, 60, 90, 120].map((min) => (
            <button key={min} type="button" onClick={() => changeLimit(min)} aria-pressed={limit === min}
              className={`min-h-[48px] px-5 py-2.5 rounded-full font-bold text-sm btn-press border ${
                limit === min
                  ? 'bg-gradient-to-r from-palm-600 to-palm-500 text-white border-palm-600 shadow-palm-glow'
                  : 'border-gold-400/50 text-gold-700 dark:text-gold-300'
              }`}>
              {min === 0 ? 'Band' : `${min} minute`}
            </button>
          ))}
        </div>
      </section>

      <section className={sectionCls}>
        {goldBar}
        <h2 className={headCls}><Volume2 size={18} className="text-gold-600 dark:text-gold-400" /> Awaaz</h2>
        <p className={subCls}>
          App mein background music nahi hai. Qaida mein harf dabane par awaaz khud chalti hai — chahein to band kar dein,
          phir awaaz sirf Sunno dabane par aye gi.
        </p>
        <button type="button" aria-pressed={autoplay}
          onClick={() => { const next = !autoplay; setAutoplay(next); setQaidaAutoplay(next); }}
          className={`min-h-[48px] px-6 py-2.5 rounded-full font-bold text-sm btn-press border ${
            autoplay
              ? 'bg-gradient-to-r from-palm-600 to-palm-500 text-white border-palm-600 shadow-palm-glow'
              : 'border-gold-400/50 text-gold-700 dark:text-gold-300'
          }`}>
          Harf ki awaaz khud chalao: {autoplay ? 'On' : 'Off'}
        </button>
      </section>

      <section className={sectionCls}>
        {goldBar}
        <h2 className={headCls}><MoonStar size={18} className="text-gold-600 dark:text-gold-400" /> Sonay se pehle ki kahani</h2>
        <p className={subCls}>Andheri screen, kahani ki awaaz, aur sleep timer — waqt pura honay par awaaz khud band.</p>
        <Link to="/bedtime"
          className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press">
          Bedtime mode kholo <ArrowRight size={16} />
        </Link>
      </section>

      <section className={sectionCls}>
        {goldBar}
        <h2 className={headCls}><RefreshCw size={18} className="text-gold-600 dark:text-gold-400" /> App update</h2>
        <p className={subCls}>
          Mojooda version: <strong>{BUNDLE_VERSION}</strong>
          {ota?.runningBundle ? <> · chal raha bundle: <strong>{ota.runningBundle}</strong></> : null}
          {ota?.offered ? <> · server par: <strong>{ota.offered}</strong></> : null}
        </p>
        {ota?.detail && (
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
            Aakhri check{ota.at ? ` (${new Date(ota.at).toLocaleString()})` : ''}: {ota.detail}
            {ota.result === 'error' ? ' — ye error Gambler ko bata dein.' : ''}
          </p>
        )}
        <button type="button" onClick={checkUpdate} disabled={checking}
          className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press disabled:opacity-60">
          <RefreshCw size={16} /> {checking ? 'Check ho raha hai…' : 'Abhi update check karo'}
        </button>
      </section>
    </div>
  );
}

export default function Settings() {
  return (
    <ParentGate>
      <SettingsInner />
    </ParentGate>
  );
}
