import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, NotebookPen } from 'lucide-react';
import { getLocalMistakes, groupMistakes } from '../services/mistakeNotebook';

// Home entry card for the Mistake Notebook — same pattern as QaidaCard.
// Shows the top rule from the same-phone copy; the page itself prefers
// account data when available.
export default function MistakeNotebookCard() {
  const [top, setTop] = useState(() => groupMistakes(getLocalMistakes())[0] || null);

  useEffect(() => {
    const refresh = () => setTop(groupMistakes(getLocalMistakes())[0] || null);
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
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
                <NotebookPen size={18} className="text-gold-600 dark:text-gold-400" />
              </span>
              Galtiyon ki Copy
              <span className="text-[10px] bg-palm-600/10 dark:bg-palm-400/15 text-palm-700 dark:text-palm-200 px-2.5 py-0.5 rounded-full border border-palm-600/20 dark:border-palm-400/30 normal-case tracking-normal font-bold">
                Mistake Notebook
              </span>
            </div>
            {top && (
              <span className="text-sm font-black bg-gold-400/15 text-gold-700 dark:text-gold-300 px-4 py-1.5 rounded-full border border-gold-400/40">
                Sab se zyada: {top.name} ({top.count}×)
              </span>
            )}
          </div>
          <p className="text-slate-600 dark:text-slate-300 text-base font-medium mb-5">
            {top
              ? `Tumhari tilawat mein ${top.name} ki galti sab se zyada hoti hai. Copy kholo aur usi ki mashq karo.`
              : 'Tilawat ki galtiyan yahan qaiday ke hisaab se jama hoti hain, taake mashq sahi jagah ho.'}
          </p>
          <Link
            to="/mistake-notebook"
            className="inline-flex items-center gap-2 min-h-[48px] mt-auto self-start px-6 py-2.5 rounded-full bg-gradient-to-r from-palm-600 to-palm-500 text-white font-bold text-sm shadow-palm-glow btn-press"
          >
            Copy kholo <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
