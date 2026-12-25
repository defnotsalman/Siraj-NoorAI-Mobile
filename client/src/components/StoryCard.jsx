import { Link } from "react-router-dom";
import { Bookmark, Film, Clock } from "lucide-react";
import { memo, useState } from "react";
import { getStoryVideoUrl } from "../utils/storyVideos";
import { safeParseArray } from '../utils/safeStorage.js';
import { feedback } from '../utils/feedback';

// Manuscript chapter card: cream paper, arch-framed flat illustration
// (sun/hills/tree vary by title so covers differ), Fraunces title,
// red bookmark ribbon as the one action. No gradients, no emoji.
const SCENES = [
  { sky: '#F3E5C8', sun: '#D9A441', hill: '#1F6B4A', hill2: '#22604B' },
  { sky: '#E8D3A2', sun: '#B5442C', hill: '#24506B', hill2: '#1F6B4A' },
  { sky: '#F9EFDA', sun: '#F5A623', hill: '#B5442C', hill2: '#8A5A33' },
  { sky: '#E4EFE2', sun: '#D9A441', hill: '#10332F', hill2: '#1F6B4A' },
];
function StoryCard({ story }) {
  const [isBookmarked, setIsBookmarked] = useState(
    () => Boolean(story?.id) && safeParseArray('bookmarks').includes(story.id)
  );
  const videoUrl = getStoryVideoUrl(story);
  const toggleBookmark = (e) => {
    e.preventDefault(); e.stopPropagation(); feedback.tap();
    const bookmarks = safeParseArray('bookmarks');
    const next = bookmarks.includes(story.id)
      ? bookmarks.filter(b => b !== story.id) : [...bookmarks, story.id];
    setIsBookmarked(next.includes(story.id));
    localStorage.setItem('bookmarks', JSON.stringify(next));
  };
  const scene = SCENES[(story.title?.length || 0) % SCENES.length];
  const durationLabel = story.duration || story.readingTime || story.durationLabel || null;
  const title = (story.title || '').replace(/\bS Advice\b/g, "Prophet's Advice");
  return (
    <article className="surface-paper relative flex h-full flex-col rounded-[1.1rem] p-4">
      <button onClick={toggleBookmark}
        aria-label={isBookmarked ? 'Nishan hatao' : 'Kahani par nishan lagao'}
        aria-pressed={isBookmarked}
        className={`btn-press absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#2E2118]/20 bg-[#FFFDF4] ${isBookmarked ? 'text-[#B5442C]' : 'text-[#6B5B4A]'}`}>
        <Bookmark fill={isBookmarked ? "currentColor" : "none"} size={20} />
      </button>
      <div className="overflow-hidden rounded-t-[999px] rounded-b-[0.8rem] border-[3px] border-[#C8A86B]" aria-hidden="true">
        <svg viewBox="0 0 300 170" className="block h-[150px] w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="300" height="170" fill={scene.sky} />
          <circle cx="222" cy="46" r="26" fill={scene.sun} />
          <path d="M0 118 Q80 76 160 108 T300 100 V170 H0Z" fill={scene.hill2} />
          <path d="M0 140 Q110 104 210 132 T300 128 V170 H0Z" fill={scene.hill} />
          <rect x="52" y="96" width="8" height="42" fill="#5B3A24" />
          <circle cx="56" cy="82" r="30" fill={scene.hill} />
          <circle cx="44" cy="74" r="4" fill="#F5A623" /><circle cx="68" cy="90" r="4" fill="#B5442C" />
          <path d="M120 52 q8-8 16 0 M148 40 q8-8 16 0" stroke="#2E2118" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      </div>
      {story.urduTitle && (
        <p className="font-nastaliq mt-3 text-right text-[20px] leading-loose text-[#B5442C]" dir="rtl">{story.urduTitle}</p>
      )}
      <h2 className="font-paper mt-1 text-[24px] font-black leading-tight text-[#2E2118]">{title}</h2>
      <p className="mt-1 line-clamp-2 flex-grow text-[15px] font-bold text-[#6B5B4A]">
        {story.description || 'Parho, suno, aur quiz khelo.'}
      </p>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] font-extrabold text-[#24506B]">
        {story.category && <span>{story.category}</span>}
        {durationLabel && <span className="inline-flex items-center gap-1"><Clock size={15} /> {durationLabel}</span>}
        {videoUrl && <span className="inline-flex items-center gap-1 text-[#B5442C]"><Film size={15} /> Video bhi hai</span>}
      </p>
      <Link to={`/story/${story.id}`} onClick={() => feedback.tap()}
        className="ribbon btn-press mt-4 flex min-h-[60px] items-center px-5 font-display text-[19px] font-extrabold">
        Safha kholo, parho
      </Link>
    </article>
  );
}
export default memo(StoryCard);
