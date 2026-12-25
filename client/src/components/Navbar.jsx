import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import UserMenu from "./Auth/UserMenu";
import ThemeToggle from "./ThemeToggle";
import AnimatedButton from "./AnimatedButton";
import { BookOpen, BookOpenCheck, Brain, Home, BookHeart, MoonStar, Trophy, Clock, User } from 'lucide-react';
import { safeParseArray } from '../utils/safeStorage.js';

/* Each destination gets its own cheerful colour (Khan Kids style);
   the active pill goes solid emerald with a chunky 3D bottom edge. */
const NAV_LINKS = [
  { to: "/", label: "Home", Icon: Home, iconClass: "text-[#FFF6E0]" },
  { to: "/qaida", label: "Qaida", Icon: BookOpenCheck, iconClass: "text-[#FFF6E0]" },
  { to: "/quran", label: "Quran", Icon: BookHeart, iconClass: "text-[#FFF6E0]" },
  { to: "/stories", label: "Kahaniyan", Icon: BookOpen, iconClass: "text-[#FFF6E0]" },
  { to: "/prayers", label: "Namaz", Icon: MoonStar, iconClass: "text-[#FFF6E0]" },
  { to: "/profile", label: "Profile", Icon: User, iconClass: "text-[#FFF6E0]" },
];

function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [pendingQuizCount, setPendingQuizCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  const [showQuizPreview, setShowQuizPreview] = useState(false);
  const [quizStats, setQuizStats] = useState(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const checkPending = () => {
      const completedStories = safeParseArray('completedStories');
      const completedQuizzes = safeParseArray('completedQuizzes');
      const pending = completedStories.filter(id => !completedQuizzes.includes(id));
      setPendingQuizCount(pending.length);

      // Load quiz stats for popup
      const records = safeParseArray('quizRecords');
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
    return `relative flex items-center gap-2 px-3 lg:px-4 py-2.5 min-h-[48px] rounded-2xl border-b-4 font-display text-[15px] font-semibold tracking-wide transition-colors duration-200 ${
      isActive
        ? 'bg-[#F5A623] text-[#10332F] border-transparent '
        : 'border-transparent text-[#FFF6E0] hover:bg-[#16403A]'
    }`;
  };

  const quizActive = location.pathname === "/quiz";

  return (
    <nav className="sticky top-0 z-50 w-full bg-[#10332F] border-b-[3px] border-[#F5A623]">
      <div
        className="mx-auto flex w-full max-w-6xl items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4"
      >
        {/* Brand */}
        <Link
          to="/"
          aria-label="SIRAAJ home"
          className="group flex min-w-0 shrink-0 items-center gap-2.5 rounded-2xl pr-1"
        >
          <img
            src="/logo.png"
            alt=""
            className="h-14 w-14 shrink-0 rounded-full bg-[#053624] object-contain p-0.5 ring-2 ring-[#F5A623]/70"
          />
          <span className="flex min-w-0 flex-col leading-none">
            <span className="font-display text-[22px] font-extrabold leading-[1.15] tracking-wide text-[#FFF6E0]">SIRAAJ</span>
            <span className="brand-urdu -mt-0.5 hidden text-[15px] leading-tight text-[#FFC531] min-[400px]:block">سراج</span>
          </span>
        </Link>

        {/* Destinations (icon-only on md, labelled from lg so nothing overflows) */}
        {user && (
          <div className="hidden flex-1 items-center justify-center gap-1 md:flex lg:gap-1.5">
            {NAV_LINKS.map(({ to, label, Icon, iconClass }) => {
              const isActive = location.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  aria-label={label}
                  aria-current={isActive ? 'page' : undefined}
                  className={navLinkClass(to)}
                >
                  <Icon size={20} strokeWidth={2.4} className={isActive ? 'text-[#10332F]' : iconClass} />
                  <span className="hidden whitespace-nowrap lg:inline">{label}</span>
                </Link>
              );
            })}

            <div
              className="relative"
              onMouseEnter={() => setShowQuizPreview(true)}
              onMouseLeave={() => setShowQuizPreview(false)}
            >
              <Link
                to="/quiz"
                aria-label={pendingQuizCount > 0 ? `Quiz, ${pendingQuizCount} waiting` : 'Quiz'}
                aria-current={quizActive ? 'page' : undefined}
                className={navLinkClass("/quiz")}
              >
                <Brain size={20} strokeWidth={2.4} className={quizActive ? 'text-[#10332F]' : 'text-[#FFF6E0]'} />
                <span className="hidden whitespace-nowrap lg:inline">Quiz</span>
                {pendingQuizCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-[var(--gold)] px-1 font-display text-xs font-bold text-[var(--ink)]  dark:border-night-900">
                    {pendingQuizCount}
                  </span>
                )}
              </Link>

              {/* Quiz score log popover (pt-3 bridge keeps hover alive) */}
              {showQuizPreview && quizStats && (
                <div className="absolute right-0 top-full z-50 w-72 pt-3">
                  <div className="rounded-3xl border-2 border-b-[6px] border-palm-900/10 bg-white p-4 shadow-lift dark:border-white/10 dark:bg-night-800">
                    <div className="mb-3 flex items-center justify-between border-b-2 border-dashed border-palm-900/10 pb-2.5 dark:border-white/10">
                      <span className="flex items-center gap-1.5 font-display text-[13px] font-semibold uppercase tracking-widest text-[#8A5A00] dark:text-[#FFC531]">
                        <Trophy size={15} /> Quiz Progress Log
                      </span>
                      <span className="rounded-full bg-palm-600/10 px-2.5 py-0.5 text-[11px] font-bold text-[var(--green)] dark:bg-white/10 dark:text-palm-200">
                        {quizStats.totalCompleted} Quiz{quizStats.totalCompleted > 1 ? 'zes' : ''}
                      </span>
                    </div>

                    <div className="mb-3 rounded-2xl border-2 border-palm-900/5 bg-cream-100 p-3 dark:border-white/5 dark:bg-white/5">
                      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-2)] dark:text-[#D8C9A8]">Latest Quiz Score</p>
                      <h4 className="mb-1 truncate font-display text-[15px] font-semibold text-[var(--ink)] dark:text-white">
                        {quizStats.latest.title}
                      </h4>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-display text-sm font-bold text-[#8A5A00] dark:text-[#FFC531]">
                          {quizStats.latest.score} / {quizStats.latest.total}  ({quizStats.latest.accuracy || Math.round((quizStats.latest.score / quizStats.latest.total) * 100)}%)
                        </span>
                        {quizStats.latest.timeTaken && (
                          <span className="flex items-center gap-1 font-mono text-[11px] font-bold text-[var(--green)] dark:text-palm-300">
                            <Clock size={11} /> {quizStats.latest.timeTaken}
                          </span>
                        )}
                      </div>
                    </div>

                    <Link
                      to="/quiz"
                      className="btn-press block rounded-2xl border-b-4 border-gold-700/70 bg-[var(--gold)] py-2.5 text-center font-display text-sm font-semibold text-[var(--ink)] "
                    >
                      View Full Log
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Right cluster: auth actions / user chip + theme, always visible */}
        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3 md:ml-0">
          {user ? (
            <div className="rounded-full bg-[#16403A] p-0.5">
              <UserMenu />
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="flex min-h-[48px] items-center rounded-2xl px-3 font-display text-[15px] font-semibold text-[#FFF6E0] hover:bg-[#16403A] sm:px-4"
              >
                Log in
              </Link>
              <AnimatedButton
                variant="gold"
                onClick={() => navigate('/register')}
                className="min-h-[48px] rounded-2xl border-b-[5px] px-4 py-2.5 sm:px-6"
              >
                Sign up
              </AnimatedButton>
            </>
          )}
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
