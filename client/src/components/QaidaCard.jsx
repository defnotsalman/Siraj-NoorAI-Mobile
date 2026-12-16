import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenCheck } from 'lucide-react';
import { QAIDA_TOTAL } from '../data/qaida';
import { QAIDA_LOG_EVENT, getQaidaLog, qaidaCounts } from '../services/qaidaLog';

// Home entry card for Noorani Qaida — same pattern as HifzCard.
export default function QaidaCard() {
  const [counts, setCounts] = useState(() => qaidaCounts(getQaidaLog(), QAIDA_TOTAL));

  useEffect(() => {
    const refresh = () => setCounts(qaidaCounts(getQaidaLog(), QAIDA_TOTAL));
    window.addEventListener(QAIDA_LOG_EVENT, refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener(QAIDA_LOG_EVENT, refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return (
    <div className="h-full">
      <div className="card-surface rounded-[1.75rem] p-6 relative overflow-hidden h-full flex flex-col">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div className="absolute -top-6 -right-6 w-44 h-44 pattern-islamic opacity-70 pointer-events-none" />
        <div className="relative z-10 flex flex-col flex-1">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
            <div className="flex items-center gap-2 text-palm-700 dark:text-gold-300 font-black uppercase tracking-wider text-sm">
              <span className="w-9 h-9 rounded-full bg-gold-400/20 border border-gold-400/40 flex items-center justify-center">
                <BookOpenCheck size={18} className="text-gold-600 dark:text-gold-400" />
              </span>
              Noorani Qaida
              <span className="text-[10px] bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-2.5 py-0.5 rounded-full border border-palm-600/20 dark:border-palm-400/30 normal-case tracking-normal font-bold">
                Harf ba harf
              </span>
            </div>
            <span className="text-sm font-black bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-4 py-1.5 rounded-full border border-palm-600/20 dark:border-palm-400/30">
              {counts.learned} of {QAIDA_TOTAL} haroof
            </span>
          </div>
          <div className="w-full bg-palm-600/10 dark:bg-white/10 h-4 rounded-full overflow-hidden mb-4">
            <div
              className="bg-gradient-to-r from-palm-500 to-palm-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${(counts.learned / QAIDA_TOTAL) * 100}%` }}
            />
          </div>
          <p className="text-slate-600 dark:text-slate-300 text-base font-medium mb-5">
            {counts.learned === 0
              ? 'Alif se Yaa tak — har harf ki sahi awaaz aur munh ki position seekho.'
              : counts.learned >= QAIDA_TOTAL
                ? 'Saaray haroof seekh liye. Ab harakat aur jure hue haroof ki practice karo.'
                : `Bohat khoob, ${counts.learned} haroof ho gaye. Agla harf seekhne chalein?`}
          </p>
          <Link
            to="/qaida"
            className="inline-flex items-center gap-2 min-h-[48px] mt-auto self-start px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press"
          >
            Qaida kholo <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
