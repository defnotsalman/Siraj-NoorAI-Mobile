import { useState, useEffect, useRef } from "react";
import API_BASE from '../services/api';
import { fetchJsonCached } from '../services/offlineCache';
import { useParams, useNavigate } from "react-router-dom";
import AIChat from "../components/AI/AIChat";
import ProgressBar from "../components/ProgressBar";
import AudioPlayer from "../components/AudioPlayer";
import EnglishAudioPlayer from "../components/EnglishAudioPlayer";
import { Volume2, VolumeX, Bot, ClipboardList, Bookmark, ArrowLeft, Sparkles, Play, Film, X } from "lucide-react";
import useAuth from '../hooks/useAuth';
import { updateUserProfile } from '../services/profile';
import { markStoryAsRead } from '../services/progress';
import NoorMascot from '../components/NoorMascot';
import { celebrateStars } from '../components/motion';
import { getStoryTimingUrl } from '../services/speech';
import { getStoryVideoUrl } from '../utils/storyVideos';
import { safeParseArray } from '../utils/safeStorage.js';

function StoryDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAIChat, setShowAIChat] = useState(false);
  const [showAudio, setShowAudio] = useState(false);
  const [hasRead, setHasRead] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [achievementUnlocked, setAchievementUnlocked] = useState(null);
  const [quizAttempts, setQuizAttempts] = useState(0);
  const [timingData, setTimingData] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [language, setLanguage] = useState('ur');
  const [englishSegments, setEnglishSegments] = useState([]);
  const [activeEnglishCharIndex, setActiveEnglishCharIndex] = useState(-1);
  const [isPlayingEnglish, setIsPlayingEnglish] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  // Android back gesture closes the video modal instead of leaving the page.
  useEffect(() => {
    const close = () => setIsVideoModalOpen(false);
    window.addEventListener("app:back-close-modal", close);
    return () => window.removeEventListener("app:back-close-modal", close);
  }, []);


  const activeWordRef = useRef(null);
  const lastScrolledIndex = useRef(-1);
  const currentTimeRef = useRef(0);
  const [, forceUpdate] = useState(0);

  const videoUrl = getStoryVideoUrl(story);

  const handleTimeUpdate = (time) => {
    currentTimeRef.current = time;
    forceUpdate(n => n + 1);
  };

  const activeIndex = timingData ? timingData.findIndex((item, index) => {
    const nextItem = timingData[index + 1];
    const ct = currentTimeRef.current;
    return ct >= item.start && (nextItem ? ct < nextItem.start : ct <= item.end + 2);
  }) : -1;

  useEffect(() => {
    if (showAudio && activeIndex !== -1 && activeIndex !== lastScrolledIndex.current && activeWordRef.current) {
      activeWordRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      lastScrolledIndex.current = activeIndex;
    }
  }, [activeIndex, showAudio]);

  useEffect(() => {
    if (id) {
      const bookmarks = safeParseArray('bookmarks');
      setIsBookmarked(bookmarks.includes(id));
      
      const completed = safeParseArray('completedStories');
      setHasRead(completed.includes(id));
      
      const records = safeParseArray('quizRecords');
      const attempts = records.filter(r => r.storyId === id).length;
      setQuizAttempts(attempts);
    }
  }, [id]);

  const toggleBookmark = () => {
    const bookmarks = safeParseArray('bookmarks');
    let newBookmarks;
    if (bookmarks.includes(id)) {
      newBookmarks = bookmarks.filter(b => b !== id);
      setIsBookmarked(false);
    } else {
      newBookmarks = [...bookmarks, id];
      setIsBookmarked(true);
    }
    localStorage.setItem('bookmarks', JSON.stringify(newBookmarks));
  };

  const handleListenToggle = () => {
    setShowAudio(!showAudio);
  };

  useEffect(() => {
    if (story && story.englishContent) {
      const text = story.englishContent;
      const regex = /(\s+)/;
      const parts = text.split(regex);
      let currentOffset = 0;
      const segments = parts.map((part) => {
        const start = currentOffset;
        const end = currentOffset + part.length;
        currentOffset = end;
        const isWord = !/^\s+$/.test(part) && part.length > 0;
        return { text: part, start, end, isWord };
      });
      setEnglishSegments(segments);
    }
  }, [story]);

  const handleMarkAsRead = async () => {
    if (hasRead || updating || !user || !profile) {
      setHasRead(true);
      return;
    }
    setUpdating(true);
    
    try {
      if (user) {
        localStorage.removeItem(`lastOpenedStory_${user.id}`);
      }
      
      const completed = safeParseArray('completedStories');
      if (!completed.includes(id)) {
        localStorage.setItem('completedStories', JSON.stringify([...completed, id]));
      }
      
      const currentRead = profile.storiesRead || 0;
      const newReadCount = currentRead + 1;

      const currentLocalXp = Number(localStorage.getItem(`userXp_${user.id}`) || 0);
      const baseDbXp = profile?.xp || 0;
      const currentXp = Math.max(baseDbXp, currentLocalXp);
      const newTotalXp = currentXp + 50;

      localStorage.setItem(`userXp_${user.id}`, newTotalXp.toString());
      
      await updateUserProfile(user.id, {
        storiesRead: newReadCount,
        xp: newTotalXp
      });

      try {
        await markStoryAsRead(user.id, id);
      } catch (err) {
        console.error("Failed to sync reading progress", err);
      }

      if (refreshProfile) refreshProfile();

      celebrateStars();

      let unlocked = null;
      if (newReadCount === 1) unlocked = "First Story";
      else if (newReadCount === 5) unlocked = "Book Lover";
      else if (newReadCount === 10) unlocked = "Super Reader";
      
      if (unlocked) {
         setAchievementUnlocked(unlocked);
         setTimeout(() => setAchievementUnlocked(null), 5000);
      }

      setHasRead(true);
    } catch (err) {
      console.error("Error updating progress:", err);
      const completed = safeParseArray('completedStories');
      if (!completed.includes(id)) {
        localStorage.setItem('completedStories', JSON.stringify([...completed, id]));
      }
      setHasRead(true); 
    } finally {
      setUpdating(false);
    }
  };

  useEffect(() => {
    fetchJsonCached(`${API_BASE}/api/stories/${id}`)
      .then(({ data }) => {
        setStory(data);
        setLoading(false);
        
        if (user && data) {
           localStorage.setItem(`lastOpenedStory_${user.id}`, JSON.stringify({
             id: data.id,
             title: data.title
           }));
        }
      })
      .catch(err => {
        console.error(err);
        navigate("/stories");
      });

    fetch(getStoryTimingUrl(id))
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setTimingData(data);
        }
      })
      .catch(err => console.error("Failed to fetch timing data", err));
  }, [id, navigate, user]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh]">
        <NoorMascot state="thinking" size={104} className="mb-6" />
        <h2 className="font-paper text-[26px] font-black text-[#2E2118]">Kahani khul rahi hai…</h2>
      </div>
    );
  }

  if (!story) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] text-[var(--ink)] dark:text-[var(--cream)]">
        <h1 className="text-4xl font-bold mb-4">Ye kahani nahi mili</h1>
        <button onClick={() => navigate('/stories')} className="bg-amber-400 text-slate-900 px-8 py-3 rounded-full font-bold flex items-center gap-2 hover:scale-105 transition-transform">
          <ArrowLeft size={20} /> Wapas jao
        </button>
      </div>
    );
  }

  return (
    <div className="surface-paper-plain min-h-screen px-4 py-6 pb-32 md:px-6 lg:pb-12"><div className="mx-auto flex max-w-[1100px] flex-col items-start gap-8 lg:flex-row">
      
      {/* MAIN CONTENT AREA */}
      <main className="flex-1 w-full min-w-0">
        
        <button
          onClick={() => navigate('/stories')}
          className="btn-press mb-4 inline-flex items-center gap-2 rounded-full bg-[var(--card)] border-2 border-[var(--border)] px-4 py-2 font-bold text-[var(--ink)]"
        >
          <ArrowLeft size={18} /> Wapas
        </button>

        {/* HERO SECTION WITH AMBIENT VIDEO BACKDROP (RED BOX FROM SCREENSHOT) */}
        <div 
          onClick={() => videoUrl && setIsVideoModalOpen(true)}
          className={`surface-paper rounded-t-[999px] rounded-b-[1.1rem] p-8 pt-16 md:py-12 md:px-12 relative flex flex-col items-center justify-center min-h-[300px] mb-8 overflow-hidden group ${
            videoUrl ? 'cursor-pointer hover:border-amber-400/40 transition-all duration-300' : ''
          }`}
        >
          {/* Static hero backdrop. The story video (200MB+) must NOT autoplay
              here: it saturates the connection and decoder before the child
              even taps Watch, then competes with the modal player. The video
              loads only when the modal opens. */}
          
          


          {/* Content overlay */}
          <div className="relative z-10 flex flex-col items-center text-center">

            <div className="font-hand text-[24px] text-[#B5442C] mb-2">
              <Sparkles size={12} /> {story.category}
            </div>
            
            <h1 className="font-paper text-[38px] md:text-5xl font-black text-[#2E2118] mb-2 text-center">
              {language === 'en' ? (story.englishTitle || story.title) : (story.urduTitle || story.title)}
            </h1>
            
            <h2 className="font-nastaliq text-[26px] md:text-3xl text-[#B5442C] mb-6 text-center leading-loose" dir={language === 'ur' ? 'rtl' : 'ltr'}>
              {language === 'en' ? (story.urduTitle || '') : (story.englishTitle || '')}
            </h2>
            {videoUrl && (
              <span className="inline-flex items-center gap-2 bg-[var(--gold)] text-[var(--night)] font-black text-sm px-5 py-2.5 rounded-full border-2 border-[var(--night)]/25">
                <Play size={15} className="fill-[var(--night)]" />
                Video dekho
              </span>
            )}
          </div>
        </div>

        {/* COMPUTE TITLE SKIP LOGIC */}
        {(() => {
          let bodyStartIndex = 0;
          let titleSkipTime = 0;
          if (timingData && timingData.length > 0) {
            for (let i = 0; i < Math.min(30, timingData.length); i++) {
              if (timingData[i].word.includes("پیارے")) {
                bodyStartIndex = i;
                titleSkipTime = timingData[i].start + 0.05;
                break;
              }
            }
          }
          
          return (
            <>
              {/* STORY TEXT (READ STORY THING) */}
              <div className="surface-paper rounded-[1.1rem] p-6 md:p-12 relative">
                
                {/* Language Toggle */}
                {story.englishContent && (
                  <div className="absolute top-8 right-8 flex items-center bg-[#F3E5C8] rounded-full p-1 border-2 border-[#2E2118]/20">
                    <button
                      onClick={() => setLanguage('ur')}
                      className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${
                        language === 'ur' ? 'bg-amber-500 text-slate-900 shadow-md' : 'text-[#6B5B4A] hover:text-[#10332F]'
                      }`}
                    >
                      اردو
                    </button>
                    <button
                      onClick={() => setLanguage('en')}
                      className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${
                        language === 'en' ? 'bg-amber-500 text-slate-900 shadow-md' : 'text-[#6B5B4A] hover:text-[#10332F]'
                      }`}
                    >
                      ENG
                    </button>
                  </div>
                )}

                <h2 className="text-xl md:text-2xl font-bold text-[#B5442C] font-paper mb-8 pb-4 border-b-2 border-dotted border-[#2E2118]/30 tracking-wide">
                  Kahani Parho
                </h2>
                
                {language === 'en' && story.englishContent ? (
                  <div className="text-left font-bold text-[#2E2118]">
                    <div className="text-[2rem] md:text-[2.5rem] leading-[3.5rem] font-bold text-[#1F6B4A] font-paper text-center mb-8 pb-4 border-b-2 border-dotted border-[#2E2118]/30">
                      {story.englishTitle}
                    </div>
                    <div className="leading-[2.5rem] md:leading-[3.5rem] text-[1.25rem] md:text-[1.5rem] whitespace-pre-wrap">
                      {englishSegments.length > 0 ? (
                        englishSegments.map((seg, idx) => {
                          const isHighlighted = seg.isWord && 
                            activeEnglishCharIndex >= seg.start && 
                            activeEnglishCharIndex < seg.end && 
                            isPlayingEnglish;
                          return (
                            <span
                              key={idx}
                              className={`transition-colors duration-150 rounded ${
                                isHighlighted ? 'text-[#2E2118] bg-amber-300/60 ' : ''
                              }`}
                            >
                              {seg.text}
                            </span>
                          );
                        })
                      ) : (
                        story.englishContent
                      )}
                    </div>
                  </div>
                ) : (
                  <div dir="rtl" className="text-right font-nastaliq text-[1.8rem] md:text-[2.4rem] leading-[3.5rem] md:leading-[4.8rem] text-[#2E2118]">
                    {(() => {
                      if (timingData && timingData.length > 0) {
                        return (
                          <div>
                            {timingData.slice(bodyStartIndex).map((item, index) => {
                              const isHighlighted = (bodyStartIndex + index) === activeIndex && showAudio;
                              return (
                                <span
                                  key={index}
                                  ref={isHighlighted ? activeWordRef : null}
                                  className={`transition-all duration-200 inline-block px-1 rounded ${
                                    isHighlighted ? "bg-amber-400 text-slate-900 font-bold scale-110 " : ""
                                  }`}
                                >
                                  {item.word}{" "}
                                </span>
                              );
                            })}
                          </div>
                        );
                      } else {
                        return <div className="leading-[3.5rem] md:leading-[4.5rem] text-[1.5rem] md:text-[2rem] whitespace-pre-wrap">{story.content}</div>;
                      }
                    })()}
                  </div>
                )}
              </div>

              {/* MORAL LESSON */}
              {(story.moralLesson || story.englishMoralLesson) && (
                <div className="mt-16 bg-[#E4EFE2] border-2 border-[#1F6B4A]/40 rounded-[1.1rem] p-6 md:p-8 relative">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full "></div>
                  
                  <div className="flex items-center gap-4 mb-6 relative z-10">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-[#047857] text-2xl ">
                      
                    </div>
                    <h3 className="text-xl md:text-2xl font-bold text-[#1F6B4A] font-paper text-shadow-sm">
                      Moral Lesson
                    </h3>
                  </div>
                  
                  {language === 'en' && story.englishMoralLesson ? (
                    <p className="leading-relaxed font-bold text-left relative z-10 text-[18px] text-[#2E2118]">
                      {story.englishMoralLesson}
                    </p>
                  ) : (
                    <p 
                      dir="rtl" 
                      className="text-right font-nastaliq text-[1.8rem] md:text-[2.2rem] leading-[3rem] md:leading-[4rem] text-[#10332F] relative z-10"
                    >
                      {story.moralLesson}
                    </p>
                  )}
                </div>
              )}

              {/* FIXED BOTTOM AUDIO PLAYER - Urdu */}
              {showAudio && language === 'ur' && (
                <div className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 md:pb-6 pointer-events-none flex justify-center">
                  <div className="w-full max-w-[600px] pointer-events-auto">
                    <AudioPlayer storyId={story.id} onTimeUpdate={handleTimeUpdate} compact={true} startTime={0} />
                  </div>
                </div>
              )}

              {/* FIXED BOTTOM AUDIO PLAYER - English */}
              {showAudio && language === 'en' && (
                <div className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 md:pb-6 pointer-events-none flex justify-center">
                  <div className="w-full max-w-[600px] pointer-events-auto">
                    <EnglishAudioPlayer
                      text={story.englishContent}
                      onCharIndexChange={(idx) => setActiveEnglishCharIndex(idx)}
                      onIsPlayingChange={(playing) => setIsPlayingEnglish(playing)}
                    />
                  </div>
                </div>
              )}
            </>
          );
        })()}
      </main>

      {/* RIGHT SIDEBAR (INTERACTIVE TOOLS) */}
      <aside className="w-full lg:w-80 shrink-0 flex flex-col gap-6 lg:sticky lg:top-28 z-10">
        
        <div className="surface-paper rounded-[1.1rem] p-6">
          <h3 className="font-hand text-[24px] text-[#B5442C] mb-4 text-center">
            Ab kya karein?
          </h3>
          
          <div className="flex flex-col gap-4">
            
            {/* Watch Animated Video Sidebar Button */}
            {videoUrl && (
              <button 
                onClick={() => setIsVideoModalOpen(true)}
                className="btn-press w-full flex items-center gap-4 p-4 rounded-2xl font-bold bg-[var(--gold)] text-[var(--night)] border-2 border-[var(--night)]/25"
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-[var(--night)] text-[var(--gold)]">
                  <Film size={22} />
                </div>
                <span className="text-sm md:text-base font-black">Watch Video</span>
              </button>
            )}

            <button 
              onClick={handleListenToggle}
              className="btn-press w-full flex items-center gap-4 p-4 rounded-2xl font-bold border-2 border-[var(--night)]/25 bg-[var(--green)] text-[var(--cream)]"
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-[var(--cream)] text-[var(--green)]">
                {showAudio ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </div>
              <span className="text-sm md:text-base">{showAudio ? 'Close Audio' : 'Listen'}</span>
            </button>

            <button 
              onClick={() => setShowAIChat(true)}
              className="btn-press w-full flex items-center gap-4 p-4 rounded-2xl font-bold border-2 border-[var(--border)] bg-[var(--card)] text-[var(--ink)]"
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-[var(--red)] text-[var(--cream)]">
                <Bot size={20} />
              </div>
              <span className="text-sm md:text-base">Ask AI</span>
            </button>

            <button 
              onClick={() => {
                if (hasRead) navigate(`/quiz/${id}`);
              }}
              className={`btn-press w-full flex items-center gap-4 p-4 rounded-2xl font-bold border-2 ${
                hasRead
                  ? 'border-[var(--border)] bg-[var(--card)] text-[var(--ink)] cursor-pointer'
                  : 'border-[var(--border)] bg-[var(--paper-2)] text-[var(--ink-2)] cursor-not-allowed'
              }`}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${hasRead ? 'bg-[var(--lapis)] text-[var(--cream)]' : 'bg-[var(--card)] text-[var(--ink-2)]'}`}>
                <ClipboardList size={20} />
              </div>
              <span className="text-sm md:text-base flex-1 text-left">
                {quizAttempts > 0 ? `Try Again (${quizAttempts + 1}${(quizAttempts + 1) % 100 > 10 && (quizAttempts + 1) % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][((quizAttempts + 1) % 10) < 4 ? ((quizAttempts + 1) % 10) : 0]} Try)` : 'Take Quiz'}
              </span>
              {!hasRead && <span className="text-[11px] font-black uppercase tracking-wider text-[var(--cream)] bg-[var(--red)] px-2 py-1 rounded">Locked</span>}
            </button>

            <button 
              onClick={toggleBookmark}
              className={`btn-press w-full flex items-center gap-4 p-4 rounded-2xl font-bold border-2 ${
                isBookmarked
                  ? 'border-[var(--night)]/30 bg-[var(--gold)] text-[var(--night)]'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--ink)]'
              }`}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${isBookmarked ? 'bg-[var(--night)] text-[var(--gold)]' : 'bg-[var(--paper-2)] text-[var(--red)]'}`}>
                <Bookmark fill={isBookmarked ? "currentColor" : "none"} size={20} />
              </div>
              <span className="text-sm md:text-base">{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
            </button>
            
          </div>
        </div>

        {/* PROGRESS TRACKER */}
        <div className="surface-paper rounded-[1.1rem] p-6">
          <h3 className="text-[var(--ink-2)] font-bold tracking-[0.2em] text-xs uppercase mb-4 text-center">
            Reading Progress
          </h3>
          <ProgressBar hasRead={hasRead} onMarkAsRead={handleMarkAsRead} updating={updating} />
        </div>
      </aside>

      {/* ASK NOOR AI CHAT MODAL */}
      {showAIChat && (
        <AIChat storyId={story.id} storyTitle={story.title} onClose={() => setShowAIChat(false)} />
      )}

      {/* FULLSCREEN CINEMA VIDEO MODAL */}
      {isVideoModalOpen && videoUrl && (
        <div data-modal-open="true" className="fixed inset-0 z-[9999] bg-black/90 flex items-center justify-center p-4 sm:p-6 md:p-10">
          <div className="relative w-full max-w-5xl bg-[#0f1422] rounded-3xl border border-white/15 overflow-hidden shadow-2xl flex flex-col">
            
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-[#141a2e] border-b border-white/10">
              <div className="flex items-center gap-3">
                <Film className="text-amber-300" size={22} />
                <h3 className="font-bold text-lg text-white">
                  {story.englishTitle || story.title} — Animated Story
                </h3>
              </div>
              <button 
                onClick={() => setIsVideoModalOpen(false)}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Video Player */}
            <div className="relative aspect-video bg-black flex items-center justify-center">
              <video
                src={videoUrl}
                controls
                autoPlay
                playsInline
                preload="auto"
                className="w-full h-full object-contain"
              />
            </div>

          </div>
        </div>
      )}

     </div>
    </div>
  );
}

export default StoryDetails;