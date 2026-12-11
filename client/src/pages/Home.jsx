import Dashboard from "../components/Dashboard";
import DailyAyah from "../components/DailyAyah";
import DailyDua from "../components/DailyDua";
import PrayerCard from "../components/PrayerCard";
import TajweedPracticeCard from "../components/TajweedPracticeCard";
import HifzCard from "../components/HifzCard";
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
      <HifzCard />
      <ContinueReading />
      <Achievements />
      <Hero />
      <Features />
      <StoryLibrary />
    </>
  );
}

export default Home;
