import { Link, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { feedback } from "../utils/feedback";
import { Home, BookOpenCheck, BookHeart, BookOpen, MoonStar } from "lucide-react";

// Nav = curriculum (critique P0): Home / Qaida / Quran / Kahaniyan / Namaz.
// Vocab, Bookmarks and Profile live inside Home/Profile, not as tabs.
const TABS = [
  { name: "Home", path: "/", icon: Home },
  { name: "Qaida", path: "/qaida", icon: BookOpenCheck },
  { name: "Quran", path: "/quran", icon: BookHeart },
  { name: "Kahani", path: "/stories", icon: BookOpen },
  { name: "Namaz", path: "/prayers", icon: MoonStar },
];

function BottomNav() {
  const location = useLocation();
  const { user } = useAuth();
  if (!user) return null;
  const active = (p) => p === "/" ? location.pathname === "/"
    : location.pathname === p || location.pathname.startsWith(`${p}/`);
  return (
    <nav aria-label="Main" className="md:hidden fixed bottom-0 left-0 right-0 z-50 pb-[env(safe-area-inset-bottom)] bg-[#10332F] border-t-[3px] border-[#F5A623]">
      <div className="flex justify-around px-1 py-1">
        {TABS.map(({ name, path, icon: Icon }) => {
          const on = active(path);
          return (
            <Link key={path} to={path} onClick={() => feedback.tap()}
              aria-current={on ? "page" : undefined}
              className={`flex flex-col items-center justify-center min-w-[60px] min-h-[56px] px-2 rounded-xl text-[13px] font-extrabold ${
                on ? "bg-[#F5A623] text-[#10332F]" : "text-[#FFF6E0]"}`}>
              <Icon size={24} strokeWidth={on ? 2.6 : 2} />
              <span>{name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
export default BottomNav;
