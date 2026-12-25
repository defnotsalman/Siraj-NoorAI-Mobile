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

// Home layout system (round 2, 2026-12-16 — see HOME_UI_RESEARCH):
// The PAGE owns the container (max-w-6xl, px-4/6). Cards carry no
// container of their own; the previous version let each card wrap
// itself in max-w-7xl/px-4 inside a 2-col grid, which produced the
// ragged, misaligned edges the user screenshotted.
// Spacing is one 8-point scale: section gap 12 (48px), grid gap 5
// (20px), card padding 6 (24px). Grids use items-stretch and tiles
// are h-full flex columns with the CTA pinned via mt-auto, so every
// row is equal-height and edge-aligned on desktop and mobile.
// Order: greeting → today's mission (one hero) → continue learning
// (uniform tiles) → ayah/dua pair → stories → progress → grown-ups.

function SectionHeader({ label, title, subtitle }) {
  return (
    <div className="mb-5">
      <span className="font-hand text-2xl text-[var(--red)] dark:text-[#FFC531]">{label}</span>
      <h2 className="font-paper text-[28px] font-black text-[var(--ink)] dark:text-[var(--cream)] mt-0">
        {title}
      </h2>
      {subtitle && (
        <p className="text-[15px] font-bold text-[#6B5B4A] dark:text-[#D8C9A8] mt-1">
          {subtitle}
        </p>
      )}
    </div>
  );
}

const parentLinks = [
  { to: "/parent", icon: Users, title: "Walidain ka safha", subtitle: "Weekly report aur progress" },
  { to: "/bedtime", icon: MoonStar, title: "Sonay se pehle", subtitle: "Sone se pehle kahani aur dua" },
  { to: "/settings", icon: Settings, title: "Settings", subtitle: "PIN, time limit aur app update" },
];

function Home() {
  return (
    <main className="pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-0 md:pt-6 flex flex-col gap-10">
        {/* Greeting + today's one clear job */}
        <section className="flex flex-col gap-5">
          <Dashboard />
          <DailyMission />
        </section>

        {/* Continue learning: uniform equal-height tiles */}
        <section>
          <SectionHeader
            label="aage barho ~"
            title="Seekhna jaari rakho"
            subtitle="Jahan chhoda tha, wahin se aage barho"
          />
          <div className="grid md:grid-cols-2 gap-5 items-stretch">
            <QaidaCard />
            <HifzCard />
            <TajweedPracticeCard />
            <PrayerCard />
          </div>
        </section>

        {/* Daily ayah + dua: balanced pair */}
        <section>
          <SectionHeader
            label="roz ka safha ~"
            title="Aaj ki ayah aur dua"
            subtitle="Ek minute parho, dil ko sukoon do"
          />
          <div className="grid md:grid-cols-2 gap-5 items-stretch">
            <DailyAyah />
            <DailyDua />
          </div>
        </section>

        {/* Stories */}
        <section>
          <SectionHeader
            label="kitaab kholo ~"
            title="Kahaniyan parho"
            subtitle="Parho, suno, video dekho aur quiz khelo"
          />
          <div className="flex flex-col gap-8">
            <div className="cv-auto"><ContinueReading /></div>
            <div className="cv-auto"><StoryLibrary /></div>
          </div>
        </section>

        {/* Progress */}
        <section>
          <SectionHeader
            label="meri roshni ~"
            title="Meri kamyabi"
            subtitle="Badges, aur jin galtiyon par practice karni hai"
          />
          <div className="flex flex-col gap-5">
            <div className="cv-auto"><Achievements flush /></div>
            <MistakeNotebookCard />
          </div>
        </section>

        {/* Grown-ups: subtle, grouped at the bottom */}
        <section>
          <SectionHeader
            label="baron ke liye ~"
            title="Parents aur settings"
            subtitle="Offline pack, weekly report aur app ki settings"
          />
          <div className="flex flex-col gap-5">
            <OfflineCard />
            <div className="grid sm:grid-cols-3 gap-5 items-stretch">
              {parentLinks.map(({ to, icon: Icon, title, subtitle }) => (
                <Link
                  key={to}
                  to={to}
                  className="surface-paper-plain rounded-[1.1rem] border-2 border-[#2E2118]/15 p-5 min-h-[96px] h-full flex items-center gap-4 btn-press"
                >
                  <span className="shrink-0 w-12 h-12 rounded-2xl bg-palm-600/10 text-palm-700 flex items-center justify-center">
                    <Icon size={24} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-[#10332F]">{title}</span>
                    <span className="block text-sm font-medium text-[#6B5B4A]">{subtitle}</span>
                  </span>
                  <ChevronRight size={20} className="shrink-0 text-[var(--ink-2)]" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export default Home;
