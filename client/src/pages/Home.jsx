import { Link } from "react-router-dom";
import { Users, Settings, MoonStar, ChevronRight } from "lucide-react";
import Dashboard from "../components/Dashboard";
import DailyMission from "../components/DailyMission";
import DailyAyah from "../components/DailyAyah";
import DailyDua from "../components/DailyDua";
import PrayerCard from "../components/PrayerCard";
import TajweedPracticeCard from "../components/TajweedPracticeCard";
import HifzCard from "../components/HifzCard";
import QaidaCard from "../components/QaidaCard";
import MistakeNotebookCard from "../components/MistakeNotebookCard";
import OfflineCard from "../components/OfflineCard";
import ContinueReading from "../components/ContinueReading";
import Achievements from "../components/Achievements";
import StoryLibrary from "./StoryLibrary";

// Home is organised as a short, predictable journey for a child:
//   1. Greeting + streak/XP        (who am I, how am I doing)
//   2. Aaj ke 5 Minute mission     (the one thing to do today)
//   3. Seekhna jaari rakho         (Qaida, Hifz, Tajweed, Namaz)
//   4. Aaj ka Noor                 (daily ayah + dua)
//   5. Kahaniyan                   (continue reading + story library)
//   6. Meri progress               (achievements + mistake notebook)
//   7. Baron ke liye               (offline, parent dashboard, settings)
// The old page stacked 15 identical full-width cards with no headings,
// repeated the SIRAAJ branding hero mid-page, interleaved secondary
// cards (offline/mistakes) between learning cards, and buried the
// story library at the very bottom. Every feature is still here;
// only the order and grouping changed. The marketing Hero/Features
// blocks were dropped from Home (they duplicate the greeting and the
// stories CTA); the components themselves are untouched.

function SectionHeader({ label, title, subtitle }) {
  return (
    <div className="max-w-7xl mx-auto px-4 mt-10 md:mt-14 mb-1">
      <span className="text-[11px] font-black uppercase tracking-[0.2em] text-gold-600 dark:text-gold-400">
        {label}
      </span>
      <h2 className="text-2xl md:text-3xl font-black tracking-tight text-palm-900 dark:text-white mt-1">
        {title}
      </h2>
      {subtitle && (
        <p className="text-sm md:text-base font-medium text-slate-500 dark:text-slate-400 mt-1">
          {subtitle}
        </p>
      )}
    </div>
  );
}

const parentLinks = [
  { to: "/parent", icon: Users, title: "Parent Dashboard", subtitle: "Weekly report aur progress" },
  { to: "/bedtime", icon: MoonStar, title: "Bedtime Mode", subtitle: "Sone se pehle kahani aur dua" },
  { to: "/settings", icon: Settings, title: "Settings", subtitle: "PIN, time limit aur app update" },
];

function Home() {
  return (
    <main className="pb-10">
      {/* 1 — Greeting, streak, XP */}
      <Dashboard />

      {/* 2 — Today's one clear job */}
      <DailyMission />

      {/* 3 — Continue learning */}
      <SectionHeader
        label="Seekho"
        title="Seekhna jaari rakho"
        subtitle="Jahan chhoda tha, wahin se aage barho"
      />
      <div className="grid lg:grid-cols-2">
        <QaidaCard />
        <HifzCard />
        <TajweedPracticeCard />
        <PrayerCard />
      </div>

      {/* 4 — Daily ayah + dua, side by side on wider screens */}
      <SectionHeader
        label="Roz ka Noor"
        title="Aaj ki ayah aur dua"
        subtitle="Ek minute parho, dil ko sukoon do"
      />
      <div className="grid lg:grid-cols-2">
        <DailyAyah />
        <DailyDua />
      </div>

      {/* 5 — Stories: continue first, then the library */}
      <SectionHeader
        label="Kahaniyan"
        title="Prophet stories"
        subtitle="Parho, suno, video dekho aur quiz khelo"
      />
      <div className="cv-auto"><ContinueReading /></div>
      <div className="cv-auto"><StoryLibrary /></div>

      {/* 6 — Progress and gentle correction */}
      <SectionHeader
        label="Progress"
        title="Meri kamyabi"
        subtitle="Badges, aur jin galtiyon par practice karni hai"
      />
      <div className="cv-auto"><Achievements /></div>
      <MistakeNotebookCard />

      {/* 7 — Grown-ups: secondary, grouped at the bottom */}
      <SectionHeader
        label="Baron ke liye"
        title="Parents aur settings"
        subtitle="Offline pack, weekly report aur app ki settings"
      />
      <OfflineCard />
      <div className="max-w-7xl mx-auto px-4 mt-6 grid sm:grid-cols-3 gap-4">
        {parentLinks.map(({ to, icon: Icon, title, subtitle }) => (
          <Link
            key={to}
            to={to}
            className="card-surface rounded-[2rem] p-5 min-h-[96px] flex items-center gap-4 btn-press"
          >
            <span className="shrink-0 w-12 h-12 rounded-2xl bg-palm-600/10 dark:bg-gold-400/10 text-palm-700 dark:text-gold-400 flex items-center justify-center">
              <Icon size={24} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-black text-palm-900 dark:text-white">{title}</span>
              <span className="block text-sm font-medium text-slate-500 dark:text-slate-400">{subtitle}</span>
            </span>
            <ChevronRight size={20} className="shrink-0 text-slate-400" />
          </Link>
        ))}
      </div>
    </main>
  );
}

export default Home;
