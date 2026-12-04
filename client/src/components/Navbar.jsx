import { useState, useEffect } from 'react';
import { Link, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import UserMenu from "./Auth/UserMenu";
import { BookOpen, Sparkles, Brain, Home, BookHeart, Bookmark, Trophy, Clock } from 'lucide-react';

function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const [pendingQuizCount, setPendingQuizCount] = useState(0);

  const [showQuizPreview, setShowQuizPreview] = useState(false);
  const [quizStats, setQuizStats] = useState(null);

  useEffect(() => {
    const checkPending = () => {
      const completedStories = JSON.parse(localStorage.getItem('completedStories') || '[]');
      const completedQuizzes = JSON.parse(localStorage.getItem('completedQuizzes') || '[]');
      const pending = completedStories.filter(id => !completedQuizzes.includes(id));
      setPendingQuizCount(pending.length);

      // Load quiz stats for popup
      const records = JSON.parse(localStorage.getItem('quizRecords') || '[]');
      if (records.length > 0) {
        const latest = records[0];
        const totalCompleted = records.length;
        const avgScore = Math.round(
          records.reduce((acc, r) => acc + (r.score / r.total) * 100, 0) / totalCompleted
        );
        setQuizStats({
          latest,
          totalCompleted,
          avgScore
        });
      } else {
        setQuizStats(null);
      }
    };

    checkPending();
    window.addEventListener('focus', checkPending);
    window.addEventListener('storage', checkPending);
    return () => {
      window.removeEventListener('focus', checkPending);
      window.removeEventListener('storage', checkPending);
    };
  }, []);

  const navLinkClass = (path) => {
    const isActive = location.pathname === path;
    return `flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full transition-all duration-300 font-medium ${
      isActive ? 'bg-white/10 text-white shadow-inner' : 'text-slate-300 hover:text-white hover:bg-white/5'
    }`;
  };

  return (
    <nav className="sticky top-4 z-50 max-w-7xl mx-auto mt-4 px-4">
      <div className="glass-panel rounded-full px-6 py-4 flex justify-between items-center">
        
        <Link
          to="/"
          className="flex items-center gap-3 text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-500 hover:scale-105 transition-transform duration-300"
        >
          <img 
            src="/logo.jpg" 
            alt="NoorKids" 
            className="w-10 h-10 rounded-[12px] shadow-lg object-cover"
          />
          NoorKids
        </Link>

        <div className="hidden md:flex gap-2 text-white items-center">
          {user ? (
            <>
              <Link to="/" className={navLinkClass("/")}>
                <Home size={18} /> Home
              </Link>
              <Link to="/stories" className={navLinkClass("/stories")}>
                <BookOpen size={18} /> Stories
              </Link>
              <Link to="/quran" className={navLinkClass("/quran")}>
                <BookHeart size={18} /> Quran
              </Link>
              <Link to="/vocab" className={navLinkClass("/vocab")}>
                <Sparkles size={18} className="text-amber-400" /> Word Magic
              </Link>
              <Link to="/bookmarks" className={navLinkClass("/bookmarks")}>
                <Bookmark size={18} /> Bookmarks
              </Link>
              <div 
                className="relative"
                onMouseEnter={() => setShowQuizPreview(true)}
                onMouseLeave={() => setShowQuizPreview(false)}
              >
                <Link to="/quiz" className={`relative ${navLinkClass("/quiz")}`}>
                  <Brain size={18} /> Quiz
                  {pendingQuizCount > 0 && (
                    <span className="absolute top-1 right-2 w-2.5 h-2.5 bg-amber-400 rounded-full border border-slate-900 animate-pulse"></span>
                  )}
                </Link>

                {/* Sleek Quiz Score Log Popover Preview */}
                {showQuizPreview && quizStats && (
                  <div className="absolute top-full right-0 mt-2 w-72 bg-[#131722]/95 backdrop-blur-xl border border-amber-400/30 rounded-2xl p-4 shadow-[0_10px_30px_rgba(0,0,0,0.5)] z-50 animate-in fade-in zoom-in-95 duration-200">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
                      <span className="text-xs font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                        <Trophy size={14} /> Quiz Progress Log
                      </span>
                      <span className="text-[10px] bg-white/10 text-slate-300 font-bold px-2 py-0.5 rounded-full">
                        {quizStats.totalCompleted} Quiz{quizStats.totalCompleted > 1 ? 'zes' : ''}
                      </span>
                    </div>

                    <div className="bg-white/5 rounded-xl p-3 border border-white/5 mb-3">
                      <p className="text-[11px] text-slate-400 font-medium mb-1">Latest Quiz Score:</p>
                      <h4 className="text-sm font-bold text-white truncate mb-1">
                        {quizStats.latest.title}
                      </h4>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-black text-amber-300">
                          {quizStats.latest.score} / {quizStats.latest.total} ⭐ ({quizStats.latest.accuracy || Math.round((quizStats.latest.score/quizStats.latest.total)*100)}%)
                        </span>
                        {quizStats.latest.timeTaken && (
                          <span className="text-emerald-400 font-mono text-[11px] flex items-center gap-1">
                            <Clock size={11} /> {quizStats.latest.timeTaken}
                          </span>
                        )}
                      </div>
                    </div>

                    <Link 
                      to="/quiz"
                      className="block text-center text-xs font-bold text-slate-900 bg-gradient-to-r from-amber-400 to-amber-500 py-2 rounded-xl hover:scale-[1.02] transition-transform shadow-md"
                    >
                      View Full Log 📊
                    </Link>
                  </div>
                )}
              </div>
              <div className="ml-4 pl-4 border-l border-white/10">
                <UserMenu />
              </div>
            </>
          ) : (
            <div className="flex gap-4 items-center">
              <Link to="/login" className="text-slate-300 hover:text-white px-4 py-2 transition font-bold">Log in</Link>
              <Link to="/register" className="bg-gradient-to-r from-amber-500 to-amber-600 text-slate-900 px-6 py-2.5 rounded-full hover:shadow-[0_0_20px_rgba(245,158,11,0.4)] hover:scale-105 transition-all font-bold">Sign up</Link>
            </div>
          )}
        </div>

      </div>
    </nav>
  );
}

export default Navbar;