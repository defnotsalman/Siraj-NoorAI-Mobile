import { Search } from "lucide-react";

function SearchBar({ search, setSearch }) {
  return (
    <div className="relative w-full">
      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#6B5B4A]">
        <Search size={20} />
      </div>
      <input
        type="text"
        placeholder="Kahani ka naam likho…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full bg-[#FFFDF4] border-2 border-[#B5442C]/35 rounded-full py-4 pl-12 pr-6 text-[var(--ink)] placeholder:text-[var(--ink-2)] focus:outline-none focus:ring-2 focus:ring-palm-500/40 focus:border-palm-500/60 transition-all duration-300 shadow-soft dark:shadow-none"
      />
    </div>
  );
}

export default SearchBar;