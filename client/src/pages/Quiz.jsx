import { useState, useEffect, useContext, useRef } from "react";
import API_BASE from '../services/api';
import { useParams, useNavigate } from "react-router-dom";
import { getQuiz, submitQuiz } from "../services/quiz";
import { AuthContext } from "../context/AuthContext";
import { updateUserProfile } from "../services/profile";
import { checkAndUpdateStreak } from "../utils/streak";
import { AlertCircle, ArrowLeft, Trophy, BookOpen, CheckCircle2, XCircle } from "lucide-react";
import { safeParseArray } from '../utils/safeStorage.js';
import NoorMascot from "../components/NoorMascot";
import { CountUp, celebrateStars } from "../components/motion";

function Quiz() {
  const { storyId } = useParams();
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useContext(AuthContext);
  
  const [quizData, setQuizData] = useState(null);
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lang, setLang] = useState('ur');
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  
  // Track all results for the final screen
  const [allResults, setAllResults] = useState([]);
  const [isFinished, setIsFinished] = useState(false);
  const [hasSavedProgress, setHasSavedProgress] = useState(false);
  const startTimeRef = useRef(0);
  if (startTimeRef.current === 0) startTimeRef.current = Date.now();

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        // Fetch both quiz and story metadata
        const [quiz, storyRes] = await Promise.all([
          getQuiz(storyId, lang),
          fetch(`${API_BASE}/api/stories/${storyId}`).then(r => r.ok ? r.json() : null)
        ]);
        
        setQuizData(quiz);
        setStory(storyRes);
      } catch (err) {
        if (err.response && err.response.status === 404) {
          setError("Quiz for this story isn't ready yet!");
        } else {
          setError("Something went wrong loading the quiz.");
        }
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [storyId, lang]);

  // Load saved progress
  useEffect(() => {
    if (quizData && user) {
      const savedState = localStorage.getItem(`quizState_${user.id}_${storyId}`);
      if (savedState) {
        try {
          const { savedIndex, savedResults } = JSON.parse(savedState);
          setCurrentQuestionIndex(savedIndex || 0);
          setAllResults(savedResults || []);
        } catch(e) {}
      }
    }
  }, [quizData, user, storyId]);

  // Save progress on change
  useEffect(() => {
    if (user && storyId && !isFinished) {
      // Only save if they actually started the quiz (index > 0 or they answered the first question)
      if (currentQuestionIndex > 0 || allResults.length > 0) {
        localStorage.setItem(`quizState_${user.id}_${storyId}`, JSON.stringify({
          savedIndex: currentQuestionIndex,
          savedResults: allResults
        }));
      }
    }
  }, [currentQuestionIndex, allResults, user, storyId, isFinished]);

  const handleOptionSelect = async (index) => {
    if (feedback || isSubmitting) return; 
    setSelectedOption(index);
    setIsSubmitting(true);
    
    const questionId = quizData.questions[currentQuestionIndex].id;
    
    try {
      const response = await submitQuiz(storyId, [{ questionId, selectedIndex: index }], lang);
      const result = response.results[0];
      setFeedback(result);
      if (result.correct) celebrateStars();
      setAllResults(prev => [...prev, result]);
    } catch (err) {
      console.error("Failed to check answer", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < quizData.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedOption(null);
      setFeedback(null);
    } else {
      celebrateStars();
      setIsFinished(true);
    }
  };

  const handleTryAgain = () => {
    setCurrentQuestionIndex(0);
    setSelectedOption(null);
    setFeedback(null);
    setAllResults([]);
    setIsFinished(false);
    startTimeRef.current = Date.now();
    if (user) {
      localStorage.removeItem(`quizState_${user.id}_${storyId}`);
    }
  };

  // --- RESULTS SCREEN EFFECT ---
  // MUST be before early returns to obey Rules of Hooks!
  useEffect(() => {
    if (isFinished && !hasSavedProgress && profile) {
      setHasSavedProgress(true);
      const score = allResults.filter(r => r.correct).length;
      
      // They get 50 XP for reading + 10 XP per correct question
      const earnedXp = 50 + (score * 10);
      
      // Calculate streak
      const today = new Date().toISOString().split('T')[0];
      const storedLastRead = localStorage.getItem(`lastReadDate_${user.id}`);
      const lastRead = storedLastRead ? new Date(storedLastRead).toISOString().split('T')[0] : null;
      
      let newStreak = profile.streak || 0;
      if (lastRead !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        
        if (lastRead === yesterdayStr) {
          newStreak += 1;
        } else {
          newStreak = 1;
        }
      }
      
      // Mark quiz as completed in localStorage (legacy simple array)
      const finishedQuizzes = safeParseArray('completedQuizzes');
      if (!finishedQuizzes.includes(storyId)) {
        localStorage.setItem('completedQuizzes', JSON.stringify([...finishedQuizzes, storyId]));
      }

      // Calculate time taken
      const timeTakenSecs = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      const mins = Math.floor(timeTakenSecs / 60);
      const secs = timeTakenSecs % 60;
      const formattedTime = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;

      // Save detailed quiz record for the history page
      const quizRecords = safeParseArray('quizRecords');
      const newRecord = {
        id: Date.now().toString(),
        storyId,
        title: story ? (story.urduTitle || story.title) : "Story Quiz",
        englishTitle: story ? story.englishTitle : "",
        score,
        total: quizData.questions.length,
        accuracy: Math.round((score / quizData.questions.length) * 100),
        timeTaken: formattedTime,
        timeTakenSecs,
        date: new Date().toISOString()
      };
      localStorage.setItem('quizRecords', JSON.stringify([newRecord, ...quizRecords]));
      
      // Update streak
      checkAndUpdateStreak(user, profile, refreshProfile);

      // Clear the saved progress so they can retake from scratch next time
      localStorage.removeItem(`quizState_${user.id}_${storyId}`);

      // Calculate consolidated XP from both Supabase and localStorage
      const currentLocalXp = Number(localStorage.getItem(`userXp_${user.id}`) || 0);
      const baseDbXp = profile?.xp || 0;
      const currentXp = Math.max(baseDbXp, currentLocalXp);
      const newTotalXp = currentXp + earnedXp;

      // Save locally first for instant zero-lag UI updates
      localStorage.setItem(`userXp_${user.id}`, newTotalXp.toString());

      updateUserProfile(user.id, {
        xp: newTotalXp,
        streak: newStreak
      })
      .then(() => {
        if (refreshProfile) refreshProfile();
      })
      .catch(err => console.error("Failed to save progress", err));
    }
  }, [isFinished, hasSavedProgress, profile, allResults, user?.id, storyId]);

  if (loading) {
    return (
      <div className="surface-paper min-h-[70vh] flex flex-col justify-center items-center text-center px-6 rounded-[1.1rem]">
        <NoorMascot state="thinking" size={104} className="mb-6" />
        <h2 className="text-2xl font-bold text-[var(--ink)]">Getting your quiz ready...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[70vh] flex flex-col justify-center items-center text-white text-center px-4">
        <AlertCircle size={56} className="text-[#B5442C] mb-6" />
        <h2 className="font-paper text-[30px] font-black text-[#2E2118] mb-8">{error}</h2>
        <button 
          onClick={() => navigate(`/story/${storyId}`)}
          className="btn-press big-thumb flex items-center gap-2 bg-[#F5A623] text-[#10332F] px-8"
        >
          <ArrowLeft size={20} /> Kahani par wapas
        </button>
      </div>
    );
  }

  // --- RESULTS SCREEN RENDER ---
  if (isFinished) {
    const score = allResults.filter(r => r.correct).length;
    const total = quizData.questions.length;
    
    let message;
    if (score === total) {
      message = "Amazing! You really know this story!";
    } else if (score >= total / 2) {
      message = "Great job! You remembered a lot!";
    } else {
      message = "Nice try! Want to read the story again and try once more?";
    }

    return (
      <div className="max-w-2xl mx-auto p-4 md:p-10 mt-10">
        <div className="surface-paper rounded-[1.1rem] p-10 text-center text-[#2E2118]">
          <NoorMascot state="celebrate" size={140} className="mx-auto mb-4" />
          <div className="w-20 h-20 mx-auto bg-amber-400/20 rounded-full flex items-center justify-center mb-6 border border-amber-400/30 ">
            <Trophy size={40} className="text-[#8A5A00]" />
          </div>
          <h1 className="text-4xl font-bold text-[#8A5A00] mb-2">Quiz Complete!</h1>
          <h2 className="text-6xl font-black text-[#10332F] mb-6 drop-shadow-md"><CountUp value={score} /> / {total}</h2>
          <p className="text-xl mb-12 text-[#5B4A38] font-medium">{message}</p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={handleTryAgain}
              className="flex-1 flex items-center justify-center gap-2 bg-[#FFFDF4] border-2 border-[#B5442C]/40 text-[#10332F] px-8 py-4 rounded-full text-lg font-bold transition-all"
            >
              Try Again
            </button>
            <button 
              onClick={() => navigate(`/story/${storyId}`)}
              className="flex-1 flex items-center justify-center gap-2 bg-amber-400 text-slate-900 px-8 py-4 rounded-full text-lg font-bold hover:scale-105 transition-all shadow-lg"
            >
              <BookOpen size={20} /> Kahani par wapas
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- QUESTION FLOW ---
  const currentQuestion = quizData?.questions?.[currentQuestionIndex];
  
  if (!quizData || !currentQuestion) {
    return (
      <div className="surface-paper min-h-[70vh] flex flex-col justify-center items-center text-center px-6 rounded-[1.1rem]">
        <AlertCircle size={56} className="text-[#B5442C] mb-6" />
        <h2 className="font-paper text-[30px] font-black text-[#2E2118] mb-8">Is kahani ka quiz abhi tayyar nahi.</h2>
        <button 
          onClick={() => navigate(`/story/${storyId}`)}
          className="btn-press big-thumb flex items-center gap-2 bg-[#F5A623] text-[#10332F] px-8"
        >
          <ArrowLeft size={20} /> Kahani par wapas
        </button>
      </div>
    );
  }

  const progressPercent = ((currentQuestionIndex) / quizData.questions.length) * 100;

  return (
    <div className="max-w-3xl mx-auto p-4 md:px-6 md:py-4 mt-2 md:mt-4">
      
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-xl md:text-2xl font-bold text-[var(--ink)] dark:text-[var(--cream)] mb-2 flex items-center gap-2">
          <NoorMascot state={feedback ? (feedback.correct ? 'happy' : 'thinking') : 'idle'} size={52} className="shrink-0" />
          <BookOpen className="text-[var(--green)] dark:text-palm-300" size={20} /> {story ? story.title : "Quiz"}
        </h1>
        <div className="flex justify-between items-center text-xs font-bold text-[var(--ink-2)] dark:text-[#D8C9A8] mb-2 uppercase tracking-wider">
          <span>Question {currentQuestionIndex + 1} of {quizData.questions.length}</span>
          
          {/* Language Toggle */}
          <div className="flex bg-[var(--card)] dark:bg-[#16403A] rounded-lg p-1 border border-[var(--border)] dark:border-white/10 shadow-inner scale-90 origin-right">
            <button
              onClick={() => {
                if (lang !== 'ur') {
                  setLang('ur');
                  setFeedback(null);
                  setSelectedOption(null);
                }
              }}
              className={`px-3 py-1 rounded-md transition-all text-xs font-bold ${lang === 'ur' ? 'bg-[var(--gold)] text-[var(--ink)] shadow-sm' : 'text-[var(--ink-2)] dark:text-[#D8C9A8]'}`}
            >
              اردو
            </button>
            <button
              onClick={() => {
                if (lang !== 'en') {
                  setLang('en');
                  setFeedback(null);
                  setSelectedOption(null);
                }
              }}
              className={`px-3 py-1 rounded-md transition-all text-xs font-bold ${lang === 'en' ? 'bg-[var(--green)] text-white shadow-sm' : 'text-[var(--ink-2)] dark:text-[#D8C9A8]'}`}
            >
              EN
            </button>
          </div>
        </div>
        <div className="w-full h-1.5 bg-[var(--border)] dark:bg-white/15 rounded-full overflow-hidden">
          <div 
            className="h-full bg-amber-500 transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="surface-paper rounded-[1.1rem] p-5 md:p-8 text-[#2E2118]" dir={lang === 'ur' ? 'rtl' : 'ltr'}>
        <h2 className={`mb-6 text-[#2E2118] text-start ${lang === 'ur' ? 'font-urdu text-[1.4rem] md:text-[1.8rem] leading-[2.2rem] md:leading-[3rem]' : 'text-xl md:text-2xl font-bold leading-snug font-sans'}`}>
          {currentQuestion.question}
        </h2>

        <div className="flex flex-col gap-3 mb-4">
          {currentQuestion.options.map((opt, index) => {
            
            let btnClass = "bg-[#FFFDF4] border-[#B5442C]/35 hover:border-[#1F6B4A] text-[#2E2118]";
            let Icon = null;
            
            if (feedback) {
              if (index === feedback.correctIndex) {
                btnClass = "bg-emerald-100 border-emerald-700 text-emerald-900"; 
                Icon = CheckCircle2;
              } else if (index === selectedOption && !feedback.correct) {
                btnClass = "bg-[#F9E2D8] border-[#B5442C] text-[#7A2E1D]";
                Icon = XCircle;
              } else {
                btnClass = "bg-[#F3E5C8] border-transparent text-[var(--ink-2)]"; 
              }
            } else if (selectedOption === index) {
              btnClass = "bg-[#FDEBC8] border-[#D9A441] text-[#7A4D00]  scale-[1.01]";
            }

            return (
              <button
                key={index}
                onClick={() => handleOptionSelect(index)}
                disabled={feedback !== null || isSubmitting}
                style={feedback && index === selectedOption && !feedback.correct ? { transform: 'rotate(-1deg) scale(0.99)' } : undefined}
                className={`relative w-full text-start px-5 py-3 rounded-xl border-2 transition-all duration-300 flex items-center justify-between ${btnClass} ${lang === 'ur' ? 'font-urdu text-[1.1rem] md:text-[1.25rem] leading-[1.6rem] md:leading-[2rem]' : 'font-sans text-sm font-medium'}`}
                dir={lang === 'ur' ? 'rtl' : 'ltr'}
              >
                <span>{opt}</span>
                {Icon && <Icon className="shrink-0 ml-3" size={18} />}
              </button>
            );
          })}
        </div>

        {/* Feedback Section */}
        {feedback && (
          <div className={`mt-4 p-4 rounded-xl border-2 animate-in fade-in slide-in- ${
              feedback.correct 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-100' 
                : 'bg-red-500/10 border-red-500/20 text-red-100'
            }`}>
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 shrink-0 ${feedback.correct ? 'text-[#047857]' : 'text-[var(--red)]'}`}>
                  {feedback.correct ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                </div>
                <div>
                  <h3 className={`font-bold mb-1 ${feedback.correct ? 'text-[#047857]' : 'text-[var(--red)]'} ${lang === 'ur' ? 'font-urdu text-[1.4rem] md:text-[1.6rem]' : 'text-base'}`}>
                    {feedback.correct 
                      ? (lang === 'ur' ? 'بہت خوب! صحیح جواب!' : 'Awesome! Correct Answer!') 
                      : (lang === 'ur' ? 'غلط جواب!' : 'Incorrect!')}
                  </h3>
                  <p className={`text-[#5B4A38] leading-snug ${lang === 'ur' ? 'font-urdu text-[1.2rem] md:text-[1.4rem] leading-relaxed' : 'font-sans text-sm'}`}>
                    {feedback.explanation}
                  </p>
                </div>
              </div>
            </div>
        )}

        {/* Action Button */}
        <div className="flex justify-end mt-4">
          {feedback && (
            <button
              onClick={handleNextQuestion}
              className="bg-amber-400 text-slate-900 px-6 py-2.5 rounded-full text-base font-bold hover:scale-105 transition-all shadow-md flex items-center gap-2"
            >
              {currentQuestionIndex < quizData.questions.length - 1 ? "Next Question" : "See Results"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default Quiz;