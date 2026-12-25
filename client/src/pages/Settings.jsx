import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock3, LockKeyhole, Mic, MoonStar, RefreshCw, Settings as SettingsIcon, Trash2, Volume2 } from 'lucide-react';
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
  getVoiceConsent,
  setVoiceConsent,
  requestVoiceDeletion,
  getVoiceDeleteRequestedAt,
} from '../services/trustPack';
import { feedbackSoundOn, feedbackHapticOn, setFeedbackSound, setFeedbackHaptic } from '../utils/feedback';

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
  const [voiceConsent, setVoiceConsentState] = useState(getVoiceConsent());
  const [voiceDeletedAt, setVoiceDeletedAt] = useState(getVoiceDeleteRequestedAt());
  const [fbSound, setFbSound] = useState(feedbackSoundOn());
  const [fbHaptic, setFbHaptic] = useState(feedbackHapticOn());
  const [calm, setCalm] = useState(() => { try { return localStorage.getItem('siraaj_calm_motion') === '1'; } catch { return false; } });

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
  const goldBar = <div className="absolute top-0 left-0 right-0 h-1.5 bg-transparent" />;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-black text-palm-950 dark:text-white mb-2 flex items-center gap-3">
        <NoorMascot state="idle" size={60} className="shrink-0" />
        <SettingsIcon className="text-[#8A5A00] dark:text-[#FFC531]" /> Settings
      </h1>
      <p className="text-slate-600 dark:text-slate-300 mb-6">Walidain ke controls — sab kuch isi phone par save hota hai.</p>
      {msg && (
        <p className="mb-5 text-sm font-semibold text-palm-800 dark:text-palm-100 bg-palm-600/10 dark:bg-palm-400/10 border border-palm-600/25 dark:border-palm-400/30 rounded-2xl px-4 py-3">{msg}</p>
      )}

      <section className={sectionCls}>
        {goldBar}
        <h2 className={headCls}><LockKeyhole size={18} className="text-[#8A5A00] dark:text-gold-400" /> Walidain ka PIN</h2>
        <p className={subCls}>
          {pinSet
            ? 'PIN laga hua hai. Walidain ka safha aur Settings PIN se khulte hain.'
            : 'PIN lagayein taake Parent Dashboard aur Settings sirf walidain khol sakein.'}
        </p>
        <div className="flex flex-wrap items-end gap-3">
          {pinSet && (
            <label className="block">
              <span className="block text-xs font-bold text-[var(--ink-2)] dark:text-[#D8C9A8] mb-1.5">Purana PIN</span>
              <input type="password" inputMode="numeric" maxLength={4} value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))} className={pinInputCls} aria-label="Purana PIN" />
            </label>
          )}
          <label className="block">
            <span className="block text-xs font-bold text-[var(--ink-2)] dark:text-[#D8C9A8] mb-1.5">{pinSet ? 'Naya PIN' : 'PIN chunein'}</span>
            <input type="password" inputMode="numeric" maxLength={4} value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} className={pinInputCls} aria-label="Naya PIN" />
          </label>
          <button type="button" onClick={savePin}
            className="inline-flex items-center min-h-[48px] px-6 py-2.5 rounded-full bg-[var(--green)] text-white font-bold text-sm  btn-press">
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
        <h2 className={headCls}><Clock3 size={18} className="text-[#8A5A00] dark:text-gold-400" /> Roz ke waqt ki had</h2>
        <p className={subCls}>Had puri honay par naram si lock screen aye gi. Walidain PIN se 30 minute aur de sakte hain.</p>
        <div className="flex flex-wrap gap-2.5">
          {[0, 30, 60, 90, 120].map((min) => (
            <button key={min} type="button" onClick={() => changeLimit(min)} aria-pressed={limit === min}
              className={`min-h-[48px] px-5 py-2.5 rounded-full font-bold text-sm btn-press border ${
                limit === min
                  ? 'bg-[var(--green)] text-white border-palm-600 '
                  : 'border-gold-400/50 text-[#8A5A00] dark:text-gold-300'
              }`}>
              {min === 0 ? 'Band' : `${min} minute`}
            </button>
          ))}
        </div>
      </section>

      <section className={sectionCls}>
        {goldBar}
        <h2 className={headCls}><Volume2 size={18} className="text-[#8A5A00] dark:text-gold-400" /> Awaaz</h2>
        <p className={subCls}>
          App mein background music nahi hai. Qaida mein harf dabane par awaaz khud chalti hai — chahein to band kar dein,
          phir awaaz sirf Sunno dabane par aye gi.
        </p>
        <button type="button" aria-pressed={autoplay}
          onClick={() => { const next = !autoplay; setAutoplay(next); setQaidaAutoplay(next); }}
          className={`min-h-[48px] px-6 py-2.5 rounded-full font-bold text-sm btn-press border ${
            autoplay
              ? 'bg-[var(--green)] text-white border-palm-600 '
              : 'border-gold-400/50 text-[#8A5A00] dark:text-gold-300'
          }`}>
          Harf ki awaaz khud chalao: {autoplay ? 'On' : 'Off'}
        </button>
      </section>

      <section className={sectionCls}>
        {goldBar}
        <h2 className={headCls}><MoonStar size={18} className="text-[#8A5A00] dark:text-gold-400" /> Sonay se pehle ki kahani</h2>
        <p className={subCls}>Andheri screen, kahani ki awaaz, aur sleep timer — waqt pura honay par awaaz khud band.</p>
        <Link to="/bedtime"
          className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-[var(--green)] text-white font-bold text-sm  btn-press">
          Bedtime mode kholo <ArrowRight size={16} />
        </Link>
      </section>


      <section className={sectionCls}>
        {goldBar}
        <h2 className={headCls}><Mic size={18} className="text-[#8A5A00] dark:text-gold-400" /> Awaaz ki ijazat</h2>
        <p className={subCls}>
          Tilawat check karne ke liye bache ki awaaz record hoti hai. Ijazat band kar dein to mic nahi khule ga.
          {voiceConsent === null ? ' Abhi aap ne haan ya na nahi kaha.' : ''}
        </p>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" aria-pressed={voiceConsent === true}
            onClick={() => { setVoiceConsent(true); setVoiceConsentState(true); setMsg('Awaaz ki ijazat on hai.'); }}
            className={`min-h-[52px] px-6 py-2.5 rounded-full font-extrabold btn-press border ${voiceConsent === true ? 'bg-[var(--green)] text-white border-[var(--green)]' : 'border-[#C8A86B] text-[#8A5A00] dark:text-[#FFC531]'}`}>
            Ijazat hai
          </button>
          <button type="button" aria-pressed={voiceConsent === false}
            onClick={() => { setVoiceConsent(false); setVoiceConsentState(false); setMsg('Awaaz ki ijazat band hai — mic nahi khule ga.'); }}
            className={`min-h-[52px] px-6 py-2.5 rounded-full font-extrabold btn-press border ${voiceConsent === false ? 'bg-[var(--red)] text-white border-[var(--red)]' : 'border-[#C8A86B] text-[#8A5A00] dark:text-[#FFC531]'}`}>
            Ijazat nahi
          </button>
          <button type="button"
            onClick={() => { requestVoiceDeletion(); setVoiceDeletedAt(getVoiceDeleteRequestedAt()); setMsg('Is phone par save tilawat aur galtiyon ka record mita diya gaya.'); }}
            className="inline-flex min-h-[52px] items-center gap-2 px-6 py-2.5 rounded-full font-extrabold btn-press border border-[#B5442C]/60 text-[var(--red)] dark:text-rose-300">
            <Trash2 size={17} /> Awaaz ka record mitao
          </button>
        </div>
        {voiceDeletedAt && <p className={subCls}>Record mitane ki darkhwast: {new Date(voiceDeletedAt).toLocaleString()}</p>}
      </section>

      <section className={sectionCls}>
        {goldBar}
        <h2 className={headCls}><Volume2 size={18} className="text-[#8A5A00] dark:text-gold-400" /> Chhoti awaazein aur harkat</h2>
        <p className={subCls}>Background music kabhi nahi hai. Sirf sahi jawab par halki si awaaz aur phone ki halki si thartharahat hoti hai — chahein to band kar dein. Sukoon wala mode saari harkat band kar deta hai.</p>
        <div className="flex flex-wrap gap-2.5">
          {[
            ['Sahi jawab ki awaaz', fbSound, (v) => { setFbSound(v); setFeedbackSound(v); }],
            ['Phone ki thartharahat', fbHaptic, (v) => { setFbHaptic(v); setFeedbackHaptic(v); }],
            ['Sukoon mode (harkat band)', calm, (v) => { setCalm(v); try { localStorage.setItem('siraaj_calm_motion', v ? '1' : '0'); } catch { /* ignore */ } document.documentElement.dataset.calm = v ? '1' : ''; }],
          ].map(([label, value, apply]) => (
            <button key={label} type="button" aria-pressed={value} onClick={() => apply(!value)}
              className={`min-h-[52px] px-5 py-2.5 rounded-full font-extrabold btn-press border ${value ? 'bg-[var(--green)] text-white border-[var(--green)]' : 'border-[#C8A86B] text-[#8A5A00] dark:text-[#FFC531]'}`}>
              {label}: {value ? 'On' : 'Off'}
            </button>
          ))}
        </div>
      </section>

      <section className={sectionCls}>
        {goldBar}
        <h2 className={headCls}><RefreshCw size={18} className="text-[#8A5A00] dark:text-gold-400" /> App update</h2>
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
          className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-[var(--green)] text-white font-bold text-sm  btn-press disabled:opacity-60">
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
