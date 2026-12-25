import { useState, useEffect } from "react";
import API_BASE from '../services/api';
import { fetchJsonCached } from '../services/offlineCache';
import StoryCard from "../components/StoryCard";
import SearchBar from "../components/SearchBar";
import CategoryFilter from "../components/CategoryFilter";
import { Library, AlertCircle } from "lucide-react";
import NoorMascot from "../components/NoorMascot";
import { Stagger, SkeletonCard } from "../components/motion";

function Stories() {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("All");

  useEffect(() => {
    fetchJsonCached(`${API_BASE}/api/stories`)
      .then(({ data }) => {
        setStories(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError("Kahaniyan abhi nahi aayen. Internet check karke phir kholo.");
        setLoading(false);
      });
  }, []);

  const filteredStories = stories.filter((story) => {
    const matchesSearch = story.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      selected === "All" || story.category === selected;

    return matchesSearch && matchesCategory;
  }).sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: 'base' }));

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col justify-center items-center">
        <NoorMascot state="thinking" size={104} className="mb-6" />
        <h2 className="text-2xl font-bold text-[#8A5A00] mb-8">Loading library...</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-6xl px-4"><SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[70vh] flex flex-col justify-center items-center text-center px-4">
        <AlertCircle size={80} className="text-[var(--red)] mb-6" />
        <h2 className="text-3xl font-bold text-[#8A5A00] mb-8">{error}</h2>
      </div>
    );
  }

  return (
    <div className="surface-paper-plain min-h-screen px-4 py-6 md:px-8">
     <div className="mx-auto max-w-6xl">
      <p className="font-hand text-[26px] text-[var(--red)]">aaj ka safha ~</p>
      <h1 className="font-paper text-[38px] font-black leading-tight text-[#2E2118]">
        Kahaniyon ki <span className="text-[#1F6B4A]">kitaab</span>
      </h1>
      <p className="mt-1 text-[16px] font-bold text-[#6B5B4A]">
        {filteredStories.length} kahaniyan — ek chuno, safha kholo.
      </p>
      <div className="mt-4 flex flex-col gap-3 border-y-2 border-dotted border-[#2E2118]/30 py-3 md:flex-row md:items-center">
        <div className="w-full md:w-1/2"><SearchBar search={search} setSearch={setSearch} /></div>
        <div className="w-full overflow-x-auto md:w-1/2"><CategoryFilter selected={selected} setSelected={setSelected} /></div>
      </div>

      {filteredStories.length > 0 ? (
        <Stagger itemClassName="h-full" className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredStories.map((story) => (
            <StoryCard key={story.id} story={story} />
          ))}
        </Stagger>
      ) : (
        <div className="surface-paper mt-8 rounded-[1.1rem] px-6 py-14 text-center">
          <NoorMascot state="thinking" size={96} className="mx-auto mb-4" />
          <h3 className="font-paper text-[26px] font-black text-[#2E2118]">Ye kahani nahi mili</h3>
          <p className="font-bold text-[#6B5B4A]">Naam badal kar dekho, ya saari kahaniyan kholo.</p>
        </div>
      )}

     </div>
    </div>
  );
}

export default Stories;