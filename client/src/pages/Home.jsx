import Dashboard from "../components/Dashboard";
import DailyAyah from "../components/DailyAyah";
import DailyDua from "../components/DailyDua";
import PrayerCard from "../components/PrayerCard";
import TajweedPracticeCard from "../components/TajweedPracticeCard";
import HifzCard from "../components/HifzCard";
import QaidaCard from "../components/QaidaCard";
import ContinueReading from "../components/ContinueReading";
import Achievements from "../components/Achievements";
import Hero from "../components/Hero";
import Features from "../components/Features";
import StoryLibrary from "./StoryLibrary";

function Home() {
  return (
    <>
      <Dashboard />
      <DailyAyah />
      <DailyDua />
      <PrayerCard />
      <TajweedPracticeCard />
      <QaidaCard />
      <HifzCard />
      <div className="cv-auto"><ContinueReading /></div>
      <div className="cv-auto"><Achievements /></div>
      <div className="cv-auto"><Hero /></div>
      <div className="cv-auto"><Features /></div>
      <div className="cv-auto"><StoryLibrary /></div>
    </>
  );
}

export default Home;
