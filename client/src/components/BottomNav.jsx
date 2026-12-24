import { Link, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import useAuth from "../hooks/useAuth";
import { Home, BookOpen, Sparkles, User, LogIn, BookHeart, Bookmark } from 'lucide-react';

function BottomNav() {
  const location = useLocation();
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();

  if (!user) return null;

  const tabs = [
    { name: "Home", path: "/", icon: Home },
    { name: "Stories", path: "/stories", icon: BookOpen },
    { name: "Quran", path: "/quran", icon: BookHeart },
    { name: "Vocab", path: "/vocab", icon: Sparkles },
    { name: "Bookmarks", path: "/bookmarks", icon: Bookmark },
    { name: user ? "Profile" : "Login", path: user ? "/profile" : "/login", icon: user ? User : LogIn }
  ];

  const isTabActive = (path) =>
    path === "/"
      ? location.pathname === "/"
      : location.pathname === path || location.pathname.startsWith(`${path}/`);

  return (
    <nav aria-label="Main" className="md:hidden fixed bottom-3 left-3 right-3 z-50 pb-[env(safe-area-inset-bottom)]">
      <div className="glass-panel rounded-[2rem] shadow-lift flex justify-around px-1.5 py-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = isTabActive(tab.path);
          return (
            <Link
              key={tab.path}
              to={tab.path}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center min-w-[52px] min-h-[52px] px-2 rounded-full text-[11px] font-bold transition-colors duration-200 active:scale-95 ${
                isActive
                  ? "text-white"
                  : "text-slate-500 dark:text-slate-400 hover:text-palm-700 dark:hover:text-white hover:bg-palm-600/10 dark:hover:bg-white/5"
              }`}
            >
              {isActive && (
                <motion.span
                  aria-hidden="true"
                  layoutId={reduceMotion ? undefined : "bottom-nav-pill"}
                  className="absolute inset-0 rounded-full bg-gradient-to-br from-palm-500 to-palm-700 shadow-palm-glow"
                  transition={{ type: "spring", stiffness: 480, damping: 34, mass: 0.8 }}
                />
              )}
              <motion.span
                key={isActive ? "active" : "idle"}
                className="relative z-10 mb-0.5 flex"
                initial={reduceMotion ? false : { scale: isActive ? 0.65 : 1, y: isActive ? 3 : 0 }}
                animate={
                  reduceMotion
                    ? { scale: 1, y: 0 }
                    : { scale: isActive ? [0.65, 1.28, 1] : 1, y: 0 }
                }
                transition={{ type: "spring", stiffness: 520, damping: 16, mass: 0.7 }}
              >
                <Icon size={23} strokeWidth={isActive ? 2.5 : 2} />
              </motion.span>
              <span className="relative z-10">{tab.name}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  );
}

export default BottomNav;
