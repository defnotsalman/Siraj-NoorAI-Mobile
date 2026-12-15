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
import Hero from "../components/Hero";
import Features from "../components/Features";
import StoryLibrary from "./StoryLibrary";

function Home() {
  return (
    <>
      <Dashboard />
      <DailyMission />
      <DailyAyah />
      <DailyDua />
      <PrayerCard />
      <TajweedPracticeCard />
      <QaidaCard />
      <MistakeNotebookCard />
      <OfflineCard />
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
