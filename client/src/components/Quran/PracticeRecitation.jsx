import { useState, useRef, useEffect } from 'react';
import API_BASE from '../../services/api';
import { Mic, Square, Loader2, AlertCircle, Volume2, Pause, Sparkles, Eye, EyeOff } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { updateUserProfile } from '../../services/profile';
import { saveRecitationAttempt } from '../../services/recitationHistory';
import { advanceReveal, splitWords } from '../../utils/revealMatch';
import { safeParseArray } from '../../utils/safeStorage.js';
import NoorMascot from '../NoorMascot';
import { feedback } from '../../utils/feedback';
import { getVoiceConsent } from '../../services/trustPack';

export default function PracticeRecitation({ surahNumber, ayahNumber, targetText, hideMode = false, onToggleHideMode, onPeek, revealMode = false, onToggleRevealMode, onRevealProgress }) {
  const { user, profile, refreshProfile } = useAuth();
  const [xpAwarded, setXpAwarded] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isGrading, setIsGrading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [attemptCount, setAttemptCount] = useState(0);
  const [lastAttemptAudioUrl, setLastAttemptAudioUrl] = useState(null);
  const [isPlayingAttempt, setIsPlayingAttempt] = useState(false);

  // Hide & Recite: true once the child peeks at the hidden ayah during the
  // current attempt cycle; reset after the graded attempt is saved.
  const peekedRef = useRef(false);

  // ── Phase 6: Recite & Reveal (sped up Phase 14) ───────────────────────────
  // While recording in reveal mode, the audio captured SO FAR is sent to the
  // same grading endpoint; the returned transcript advances a reveal pointer
  // (utils/revealMatch) and the parent un-blurs those words. First check at
  // 1.5s, then each next check starts 0.4s after the previous one finishes
  // (self-scheduling, never stacked) — measured 2026-12-15, the CPU Whisper
  // engine itself takes ~9–20s per check, so the old fixed 4s interval only
  // added idle waiting between checks. Reveal is best-effort only: it never
  // blocks or loses the recording, and the final score is unchanged.
  const [revealedCount, setRevealedCount] = useState(0);
  const [revealFailed, setRevealFailed] = useState(false);
  const modeRef = useRef('normal'); // 'normal' | 'hide' | 'reveal'
  const revealTimerRef = useRef(null);
  const revealInFlightRef = useRef(false);
  const revealStateRef = useRef({ pointer: 0, transcriptCursor: 0 });
  const revealChecksRef = useRef(0);   // chunk checks attempted this recording
  const revealWorkedRef = useRef(false); // at least one chunk check succeeded
  const totalWords = splitWords(targetText).length;
  const mode = revealMode ? 'reveal' : hideMode ? 'hide' : 'normal';

  const resetReveal = () => {
    revealStateRef.current = { pointer: 0, transcriptCursor: 0 };
    setRevealedCount(0);
    onRevealProgress?.(0);
  };

  const switchMode = (next) => {
    if (isRecording || isGrading) return;
    modeRef.current = next;
    if (next === 'hide') {
      onToggleRevealMode?.(false);
      peekedRef.current = false;
      onToggleHideMode?.(true);
    } else if (next === 'reveal') {
      onToggleHideMode?.(false);
      setRevealFailed(false);
      resetReveal();
      onToggleRevealMode?.(true);
    } else {
      onToggleHideMode?.(false);
      onToggleRevealMode?.(false);
    }
  };

  const revealActiveRef = useRef(false);
  const stopRevealTimer = () => {
    revealActiveRef.current = false;
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  };

  // Self-scheduling reveal loop: check → wait 0.4s → check again, so a slow
  // engine never causes stacked requests and a fast one is never left idle
  // waiting for a fixed interval tick.
  const scheduleRevealCheck = (delayMs) => {
    if (!revealActiveRef.current) return;
    revealTimerRef.current = setTimeout(async () => {
      await runRevealCheck();
      scheduleRevealCheck(400);
    }, delayMs);
  };

  // One live-reveal check: POST the prefix audio to the normal practice
  // endpoint and advance the pointer from the returned transcript.
  // Any failure is silent — the tick is simply skipped.
  const runRevealCheck = async () => {
    if (revealInFlightRef.current) return; // never stack requests
    if (!audioChunksRef.current.length) return;
    const mimeTypeUsed = mediaRecorderRef.current?.mimeType || 'audio/webm';
    const prefixBlob = new Blob(audioChunksRef.current, { type: mimeTypeUsed });
    if (prefixBlob.size === 0) return;

    revealInFlightRef.current = true;
    revealChecksRef.current += 1;
    try {
      let extension = 'webm';
      if (mimeTypeUsed.includes('mp4')) extension = 'mp4';
      else if (mimeTypeUsed.includes('ogg')) extension = 'ogg';
      else if (mimeTypeUsed.includes('wav')) extension = 'wav';
      else if (mimeTypeUsed.includes('aac')) extension = 'aac';

      const formData = new FormData();
      formData.append('targetText', targetText);
      if (surahNumber) formData.append('surahNumber', surahNumber);
      if (ayahNumber) formData.append('ayahNumber', ayahNumber);
      formData.append('audio', prefixBlob, `recitation.${extension}`);

      const response = await fetch(`${API_BASE}/api/quran/practice`, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(30000),
      });
      const data = await response.json();
      if (!response.ok || data.aiEngineDown) return; // engine busy/offline — skip tick

      revealWorkedRef.current = true;
      let heardWords = null;
      if (data.transcript) {
        heardWords = splitWords(data.transcript);
      } else if (Array.isArray(data.words)) {
        heardWords = data.words
          .filter(w => (w.matched !== undefined ? w.matched : w.correct))
          .map(w => w.word);
      }
      if (!heardWords) return;

      const prevPointer = revealStateRef.current.pointer;
      const next = advanceReveal(splitWords(targetText), heardWords, revealStateRef.current);
      revealStateRef.current = next;
      if (next.pointer !== prevPointer) {
        setRevealedCount(next.pointer);
        onRevealProgress?.(next.pointer);
      }
    } catch {
      // Silent by design — reveal must never break the recording.
    } finally {
      revealInFlightRef.current = false;
    }
  };

  useEffect(() => {
    return () => stopRevealTimer();
  }, []);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const audioContextRef = useRef(null);
  const streamRef = useRef(null);
  const attemptAudioRef = useRef(null);

  const playAttemptAudio = () => {
    if (!lastAttemptAudioUrl) return;

    if (isPlayingAttempt) {
      if (attemptAudioRef.current) {
        attemptAudioRef.current.pause();
      }
      setIsPlayingAttempt(false);
    } else {
      if (!attemptAudioRef.current) {
        attemptAudioRef.current = new Audio(lastAttemptAudioUrl);
      } else {
        attemptAudioRef.current.src = lastAttemptAudioUrl;
      }
      
      attemptAudioRef.current.onended = () => {
        setIsPlayingAttempt(false);
      };
      
      attemptAudioRef.current.play().catch(err => {
        console.error("Failed to play user attempt audio:", err);
      });
      setIsPlayingAttempt(true);
    }
  };

  const cleanupAudio = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current) {
      if (audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(e => console.error("Error closing audio context:", e));
      }
      audioContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (attemptAudioRef.current) {
      attemptAudioRef.current.pause();
      attemptAudioRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupAudio();
      if (lastAttemptAudioUrl) {
        URL.revokeObjectURL(lastAttemptAudioUrl);
      }
    };
  }, [lastAttemptAudioUrl]);

  const toggleRecording = async () => {
    if (isRecording) {
      // Stop recording — the reveal timer always stops first; the existing
      // onstop handler then runs the normal final scoring on the full audio.
      stopRevealTimer();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    } else {
      if (getVoiceConsent() === false) {
        setError('Walidain ne awaaz ki ijazat band ki hui hai. Settings mein walidain se on karwao.');
        feedback.retry();
        return;
      }
      // Start recording
      feedback.listen();
      setError(null);
      setResult(null);
      setRevealFailed(false);
      
      // Stop user attempt audio playback if active
      if (isPlayingAttempt && attemptAudioRef.current) {
        attemptAudioRef.current.pause();
        setIsPlayingAttempt(false);
      }
      
      cleanupAudio();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        // Detect browser supported MIME types
        const mimeTypes = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/ogg;codecs=opus',
          'audio/mp4',
          'audio/aac',
          'audio/wav'
        ];
        let selectedMimeType = '';
        for (const type of mimeTypes) {
          if (MediaRecorder.isTypeSupported(type)) {
            selectedMimeType = type;
            break;
          }
        }

        const options = selectedMimeType ? { mimeType: selectedMimeType } : {};
        const mediaRecorder = new MediaRecorder(stream, options);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = async () => {
          setIsGrading(true);
          const mimeTypeUsed = mediaRecorderRef.current?.mimeType || 'audio/webm';
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeTypeUsed });
          
          // Generate a local object URL for the recorded audio so the user can listen back
          if (lastAttemptAudioUrl) {
            URL.revokeObjectURL(lastAttemptAudioUrl);
          }
          const audioUrl = URL.createObjectURL(audioBlob);
          setLastAttemptAudioUrl(audioUrl);
          
          const formData = new FormData();
          formData.append('targetText', targetText);
          if (surahNumber) formData.append('surahNumber', surahNumber);
          if (ayahNumber) formData.append('ayahNumber', ayahNumber);
          
          // Set appropriate file extension
          let extension = 'webm';
          if (mimeTypeUsed.includes('mp4')) extension = 'mp4';
          else if (mimeTypeUsed.includes('ogg')) extension = 'ogg';
          else if (mimeTypeUsed.includes('wav')) extension = 'wav';
          else if (mimeTypeUsed.includes('aac')) extension = 'aac';

          formData.append('audio', audioBlob, `recitation.${extension}`);

          try {
            const response = await fetch(`${API_BASE}/api/quran/practice`, {
              method: 'POST',
              body: formData,
            });
            const data = await response.json();
            
            if (!response.ok) {
              if (data.aiEngineDown) {
                throw new Error("AI Engine is not running. Ask your developer to start it.");
              }
              throw new Error(data.error || "Failed to grade recitation");
            }
            
            // Ensure words array is never empty — fallback to target text split into words
            if (!data.words || data.words.length === 0) {
              console.warn("[PracticeRecitation] Server returned empty words array — generating fallback from targetText");
              const fallbackWords = targetText.split(/\s+/).filter(Boolean).map(word => ({
                word: word,
                matched: false,
                correct: false,
                issue: null,
                letter: null,
                note: 'Word comparison based on Whisper transcription'
              }));
              
              // If we have a transcript, try to match words
              if (data.transcript) {
                const transcriptWords = data.transcript.split(/\s+/).filter(Boolean);
                // Simple sequential matching
                let tIdx = 0;
                for (let fw of fallbackWords) {
                  if (tIdx < transcriptWords.length) {
                    // Very simple check: if the transcript word contains the same root letters
                    const targetClean = fw.word.replace(/[\u0610-\u061A\u064B-\u065F\u0670]/g, '');
                    const transClean = transcriptWords[tIdx].replace(/[\u0610-\u061A\u064B-\u065F\u0670]/g, '');
                    if (targetClean === transClean) {
                      fw.matched = true;
                      fw.correct = true;
                    }
                    tIdx++;
                  }
                }
              }
              
              data.words = fallbackWords;
              // Recalculate score from fallback
              const correctCount = data.words.filter(w => w.matched).length;
              data.score = data.words.length > 0 ? Math.round((correctCount / data.words.length) * 100) : 0;
            }
            
            setResult(data);
            if (data.overall_pass || data.score === 100) feedback.correct(); else feedback.retry();

            // Recite & Reveal honesty: if every live chunk check failed,
            // say so gently — the final score above is still the real one.
            if (modeRef.current === 'reveal' && revealChecksRef.current > 0 && !revealWorkedRef.current) {
              setRevealFailed(true);
            }

            // Persist attempt + per-word mistakes to Supabase history
            // (fire-and-forget: never blocks or breaks the result screen)
            if (user?.id) {
              saveRecitationAttempt({
                userId: user.id,
                surahNumber,
                ayahNumber,
                score: data.score,
                words: data.words,
                peeked: peekedRef.current,
              });
            }
            peekedRef.current = false;

            // Award 10 XP & Save Mastered Ayah Progress if recitation score is 100%
            if (data.score === 100 || data.overall_pass) {
              const storageKey = user?.id ? `masteredAyahs_${user.id}` : 'masteredAyahs_guest';
              const existingMastered = safeParseArray(storageKey);
              const ayahKey = `${surahNumber}:${ayahNumber}`;
              if (!existingMastered.includes(ayahKey)) {
                existingMastered.push(ayahKey);
                localStorage.setItem(storageKey, JSON.stringify(existingMastered));
                window.dispatchEvent(new Event('quranProgressUpdated'));
              }

              if (user && profile) {
                const currentXp = profile.xp || 0;
                const newXp = currentXp + 10;
                updateUserProfile(user.id, { xp: newXp })
                  .then(() => {
                    if (user?.id) {
                      localStorage.setItem(`userXp_${user.id}`, newXp);
                    }
                    refreshProfile();
                  })
                  .catch(err => console.error("Failed to update XP for recitation:", err));
              }
              setXpAwarded(true);
            } else {
              setXpAwarded(false);
            }
          } catch (err) {
            console.error("Grading error:", err);
            setError(err.message);
          } finally {
            setIsGrading(false);
            stopRevealTimer();
            cleanupAudio();
          }
        };

        // Initialize AudioContext for visualizer
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          const audioContext = new AudioContextClass();
          audioContextRef.current = audioContext;
          const source = audioContext.createMediaStreamSource(stream);
          const analyser = audioContext.createAnalyser();
          analyser.fftSize = 64;
          const bufferLength = analyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);
          source.connect(analyser);

          const draw = () => {
            if (!canvasRef.current) return;
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            const width = canvas.width;
            const height = canvas.height;
            
            animationFrameRef.current = requestAnimationFrame(draw);
            analyser.getByteFrequencyData(dataArray);
            
            ctx.clearRect(0, 0, width, height);
            
            // Draw real-time audio visualization bars
            const barWidth = (width / bufferLength) * 1.5;
            let barHeight;
            let x = 0;
            
            for (let i = 0; i < bufferLength; i++) {
              barHeight = (dataArray[i] / 255) * height * 0.95;
              
              ctx.fillStyle = '#F5A623';
              ctx.fillRect(x, height - barHeight, barWidth - 3, barHeight);
              x += barWidth;
            }

            // Draw a subtle bottom line
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, height - 1);
            ctx.lineTo(width, height - 1);
            ctx.stroke();
          };

          // Delay slightly to ensure canvas is rendered
          setTimeout(() => {
            draw();
          }, 50);
        }

        // Recite & Reveal: fresh pointer + counters for this recording.
        if (modeRef.current === 'reveal') {
          resetReveal();
          revealChecksRef.current = 0;
          revealWorkedRef.current = false;
        }

        // Timeslice (0.5s) so audio chunks accumulate during recording —
        // the reveal checks build their prefix audio from these chunks.
        // The final graded blob is the same chunks joined, unchanged.
        mediaRecorder.start(500);
        setIsRecording(true);
        setAttemptCount(prev => prev + 1);

        if (modeRef.current === 'reveal') {
          stopRevealTimer();
          revealActiveRef.current = true;
          scheduleRevealCheck(1500); // first reveal check after 1.5s of audio
        }
      } catch (err) {
        console.error("Mic access denied or error:", err);
        setError("Mic nahi khula. Phone ki settings mein mic ki ijazat check karo.");
        cleanupAudio();
      }
    }
  };

  const passed = result && (result.overall_pass || result.score === 100);
  return (
    <div className="mt-5">
      {/* Mode: three clear states, Roman Urdu, one line each */}
      <div className="segmented flex w-full flex-nowrap" role="group" aria-label="Practice ka tareeqa">
        {[
          ['normal', Eye, 'Ayah dekho'],
          ['hide', EyeOff, 'Chhupa kar'],
          ['reveal', Sparkles, 'Lafz khulen'],
        ].map(([m, Icon, label]) => (
          <button key={m} type="button" onClick={() => { feedback.tap(); switchMode(m); }}
            disabled={isRecording || isGrading} aria-pressed={mode === m}
            className={`segmented-btn flex-1 justify-center disabled:opacity-50 ${mode === m ? (m === 'reveal' ? 'segmented-btn-active-gold' : 'segmented-btn-active') : 'text-[var(--ink-2)] dark:text-[#E8D3A2]'}`}>
            <Icon size={17} /> <span>{label}</span>
          </button>
        ))}
      </div>

      {mode === 'hide' && (
        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={() => { peekedRef.current = true; onPeek?.(); }}
            className="btn-press inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-[#C8A86B] bg-[#FFF6E0] px-4 font-extrabold text-[#10332F]">
            <Eye size={17} /> Jhanko
          </button>
          <span className="text-[15px] font-bold text-[#E8D3A2]">Ayah chhupi hai — yaad se parho.</span>
        </div>
      )}
      {mode === 'reveal' && (
        <div className="mt-3">
          <p className="text-[15px] font-bold text-[#E8D3A2]">
            {isRecording ? 'Bolte jao — lafz khud khul rahe hain…' : 'Parhna shuru karo, sahi lafz khud khulte jayenge.'}
            {' '}<span className="text-[#FFC531]">{revealedCount}/{totalWords}</span>
          </p>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/15">
            <div className="h-full bg-[#F5A623] transition-[width] duration-500"
              style={{ width: `${totalWords ? Math.round((revealedCount / totalWords) * 100) : 0}%` }} />
          </div>
        </div>
      )}

      {/* Noor + the one big thumb action */}
      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="flex items-end gap-2">
          <NoorMascot quiet={!isRecording}
            state={isGrading ? 'thinking' : isRecording ? 'listening' : passed ? 'celebrate' : result ? 'retry' : 'idle'}
            size={76} label="" />
          <p className="signpost mb-3 min-w-[118px] px-3 py-2 text-[15px] font-extrabold" aria-live="polite">
            {isGrading ? 'Sun liya… check kar raha hoon.'
              : isRecording ? 'Main sun raha hoon… tumhari baari!'
              : passed ? 'Bohat khoob!'
              : result ? 'Ek dafa aur, aaram se.'
              : 'Pehle suno, phir mic dabao.'}
          </p>
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <button type="button" onClick={toggleRecording} disabled={isGrading}
            aria-label={isRecording ? 'Recording roko' : 'Mic dabao, parho'}
            className={`btn-press flex h-[104px] w-[104px] items-center justify-center rounded-full border-4 border-[#10332F] ${
              isRecording ? 'bg-[#B5442C] text-[#FFF6E0]' : 'bg-[#F5A623] text-[#10332F]'} disabled:opacity-60`}>
            {isGrading ? <Loader2 className="animate-spin" size={40} />
              : isRecording ? <Square size={38} fill="currentColor" />
              : <Mic size={44} />}
          </button>
          <span className="whitespace-nowrap rounded-full bg-[#0B2823] px-3 py-1 text-[13px] font-extrabold text-[#FFF6E0]">
            {isGrading ? 'Check ho raha hai' : isRecording ? 'Rokne ke liye dabao' : 'Mic dabao, parho'}
          </span>
        </div>
      </div>

      {isRecording && (
        <div className="mt-3 rounded-[1rem] bg-[#0B2823] p-3">
          <canvas ref={canvasRef} width={300} height={52} className="h-[52px] w-full" aria-hidden="true" />
          <p className="text-center text-[14px] font-extrabold text-[#FFC531]">Recording ho rahi hai — bolo</p>
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-start gap-3 rounded-[1rem] border-2 border-[#B5442C]/60 bg-[#F9EFDA] p-4 text-[#7A2E1D]">
          <AlertCircle className="mt-0.5 shrink-0" />
          <p className="text-[15px] font-bold">{error}</p>
        </div>
      )}

      {result && (
        <div className="mt-4 rounded-[1.1rem] bg-[#FFF6E0] p-5 text-[#10332F]" aria-live="polite">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h5 className="font-display text-[22px] font-extrabold">
                {passed ? 'Bohat khoob! Saaf parha.' : 'Qareeb ho — ek dafa aur.'}
              </h5>
              <p className="text-[15px] font-bold text-[var(--ink-2)]">
                {passed ? '+10 XP mil gaye. Agli ayah par chalo.'
                  : 'Neeche laal lafz phir suno, phir aaram se parho.'}
                {' '}({attemptCount}. koshish)
              </p>
            </div>
            <span className={`font-display text-[30px] font-extrabold ${passed ? 'text-[var(--green)]' : 'text-[var(--red)]'}`}>
              {result.score}%
            </span>
          </div>

          {result.words?.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-end gap-x-3 gap-y-1" dir="rtl">
              {result.words.map((w, i) => {
                const ok = w.matched !== undefined ? w.matched : w.correct;
                return (
                  <span key={i} className={`font-quran text-[40px] leading-[1.9] font-bold ${
                    ok ? 'text-[var(--green)]' : 'text-[var(--red)] underline decoration-[#D9A441] decoration-[3px] underline-offset-8'}`}>
                    {w.word}
                  </span>
                );
              })}
            </div>
          )}

          {result.words?.some((w) => w.correct === false) && (
            <ul className="mt-3 space-y-2" dir="ltr">
              {result.words.filter((w) => w.correct === false).map((w, idx) => (
                <li key={idx} className="text-[15px] font-bold text-[var(--ink-2)]">
                  <span className="font-quran text-[22px] text-[#10332F]" dir="rtl">{w.word}</span>
                  {' — '}{w.note || 'ye lafz phir suno'}
                  {w.letter && <span className="text-[var(--red)]"> ({w.issue}: {w.letter})</span>}
                </li>
              ))}
            </ul>
          )}

          {lastAttemptAudioUrl && (
            <button type="button" onClick={playAttemptAudio}
              className="btn-press mt-4 inline-flex min-h-[52px] items-center gap-2 rounded-full border-[3px] border-[#10332F] bg-white px-5 font-extrabold">
              {isPlayingAttempt ? <Pause size={18} fill="currentColor" /> : <Volume2 size={18} />}
              {isPlayingAttempt ? 'Ruko' : 'Apni awaaz suno'}
            </button>
          )}
          {revealFailed && (
            <p className="mt-3 text-[14px] font-bold text-[#8A5A00]">
              Live reveal is dafa kaam nahi kar saka, lekin score tayyar hai.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
