import { lazy, Suspense, useEffect } from "react";
import Background from "./components/Background";
import Navbar from "./components/Navbar";
import BottomNav from "./components/BottomNav";
import NoorMascot from "./components/NoorMascot";
import { SkeletonCard } from "./components/motion";

import { BrowserRouter, Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";

import ProtectedRoute from "./components/Auth/ProtectedRoute";
import ErrorBoundary from "./components/ErrorBoundary";
import UsageGuard from "./components/UsageGuard";
import ParentGate from "./components/ParentGate";
import { AuthProvider } from "./context/AuthContext";
import useAuth from "./hooks/useAuth";

// Route-level code splitting: each page ships in its own chunk so the
// initial bundle stays small (the admin panel no longer loads for kids).
const Home = lazy(() => import("./pages/Home"));
const Landing = lazy(() => import("./pages/Landing"));
const Stories = lazy(() => import("./pages/Stories"));
const StoryDetails = lazy(() => import("./pages/StoryDetails"));
const Bookmarks = lazy(() => import("./pages/Bookmarks"));
const AI = lazy(() => import("./pages/AI"));
const Quiz = lazy(() => import("./pages/Quiz"));
const QuizHistory = lazy(() => import("./pages/QuizHistory"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Quran = lazy(() => import("./pages/Quran"));
const SurahDetails = lazy(() => import("./pages/SurahDetails"));
const Vocab = lazy(() => import("./pages/Vocab"));
const RecitationHistory = lazy(() => import("./pages/RecitationHistory"));
const MistakeNotebook = lazy(() => import("./pages/MistakeNotebook"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const Prayers = lazy(() => import("./pages/Prayers"));
const TajweedPractice = lazy(() => import("./pages/TajweedPractice"));
const HifzTracker = lazy(() => import("./pages/HifzTracker"));
const NooraniQaida = lazy(() => import("./pages/NooraniQaida"));
const Parent = lazy(() => import("./pages/Parent"));
const Bedtime = lazy(() => import("./pages/Bedtime"));
const CompleteProfileForm = lazy(() => import("./components/Auth/CompleteProfileForm"));

// Admin
const AdminLogin = lazy(() => import("./admin/AdminLogin"));
const AdminRoute = lazy(() => import("./admin/AdminRoute"));
const AdminDashboard = lazy(() => import("./admin/AdminDashboard"));
const AdminStories = lazy(() => import("./admin/AdminStories"));
const AdminStoryDetail = lazy(() => import("./admin/AdminStoryDetail"));
const AdminUsers = lazy(() => import("./admin/AdminUsers"));
const AdminUserDetail = lazy(() => import("./admin/AdminUserDetail"));
const AdminReviews = lazy(() => import("./admin/AdminReviews"));

function PageFallback() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading"
      className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center gap-5 px-4 py-10"
    >
      <NoorMascot state="thinking" size={112} label="" />
      <p className="font-display text-base font-bold text-emerald-900 dark:text-amber-100">
        Noor is getting things ready…
      </p>
      <div aria-hidden="true" className="grid w-full gap-4 sm:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard lines={2} className="hidden sm:block" />
      </div>
    </div>
  );
}

function AppContent() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const isLandingPage = location.pathname === '/' && !user && !loading;
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register' || location.pathname === '/admin-login' || isLandingPage;
  const isAdminPage = location.pathname.startsWith('/admin') && location.pathname !== '/admin-login';

  if (isAdminPage) {
    return (
      <Suspense fallback={<PageFallback />}>
        <div key={location.pathname} className="siraaj-page">
        <Routes>
          <Route path="/admin" element={<AdminRoute />}>
            <Route index element={<AdminDashboard />} />
            <Route path="stories" element={<AdminStories />} />
            <Route path="stories/:storyId" element={<AdminStoryDetail />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="users/:userId" element={<AdminUserDetail />} />
            <Route path="reviews" element={<AdminReviews />} />
          </Route>
        </Routes>
        </div>
      </Suspense>
    );
  }

  return (
    <>
      <Background />

      <div className={`relative z-10 ${!isAuthPage ? 'pb-24' : ''}`}>
        {!isAuthPage && <Navbar />}

        <Suspense fallback={<PageFallback />}>
          <div key={location.pathname} className="siraaj-page">
          <Routes>
            {/* Protected Main Routes */}
            <Route path="/" element={
              loading ? (
                <PageFallback />
              ) : user ? (
                <ProtectedRoute><Home /></ProtectedRoute>
              ) : (
                <Landing />
              )
            } />
            <Route path="/stories" element={<ProtectedRoute><Stories /></ProtectedRoute>} />
            <Route path="/story/:id" element={<ProtectedRoute><StoryDetails /></ProtectedRoute>} />
            <Route path="/bookmarks" element={<ProtectedRoute><Bookmarks /></ProtectedRoute>} />
            <Route path="/ai/:storyId" element={<ProtectedRoute><AI /></ProtectedRoute>} />
            <Route path="/quiz" element={<ProtectedRoute><QuizHistory /></ProtectedRoute>} />
            <Route path="/quiz/:storyId" element={<ProtectedRoute><Quiz /></ProtectedRoute>} />

            {/* Quran & Vocabulary */}
            <Route path="/quran" element={<ProtectedRoute><Quran /></ProtectedRoute>} />
            <Route path="/quran/:id" element={<ProtectedRoute><SurahDetails /></ProtectedRoute>} />
            <Route path="/vocab" element={<ProtectedRoute><Vocab /></ProtectedRoute>} />
            <Route path="/recitation-history" element={<ProtectedRoute><RecitationHistory /></ProtectedRoute>} />
            <Route path="/mistake-notebook" element={<ProtectedRoute><MistakeNotebook /></ProtectedRoute>} />
            <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
            <Route path="/prayers" element={<ProtectedRoute><Prayers /></ProtectedRoute>} />
            <Route path="/tajweed-practice" element={<ProtectedRoute><TajweedPractice /></ProtectedRoute>} />
            <Route path="/hifz" element={<ProtectedRoute><HifzTracker /></ProtectedRoute>} />
            <Route path="/qaida" element={<ProtectedRoute><NooraniQaida /></ProtectedRoute>} />

            {/* Parent Dashboard */}
            <Route path="/parent" element={<ProtectedRoute><ParentGate><Parent /></ParentGate></ProtectedRoute>} />

            {/* Authentication */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/admin-login" element={<AdminLogin />} />

            {/* Protected Routes */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />

            <Route
              path="/complete-profile"
              element={
                <ProtectedRoute>
                  <div className="pt-20 px-4 pb-32">
                    <CompleteProfileForm />
                  </div>
                </ProtectedRoute>
              }
            />

            {/* Settings */}
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/bedtime" element={<ProtectedRoute><Bedtime /></ProtectedRoute>} />
            <Route path="*" element={
              <div className="surface-night flex min-h-[80vh] flex-col items-center justify-center px-6 text-center">
                <NoorMascot state="thinking" size={120} label="" />
                <h1 className="font-display mt-4 text-[34px] font-extrabold text-[#FFF6E0]">Ye safha nahi mila</h1>
                <p className="mt-1 max-w-sm text-[16px] font-bold text-[#E8D3A2]">Path yahan khatam ho gaya. Wapas garden ki taraf chalo.</p>
                <a href="/" className="btn-press big-thumb mt-6 inline-flex items-center bg-[#F5A623] px-8 py-3 text-[#10332F]">Home par jao</a>
              </div>
            } />
          </Routes>
          </div>
        </Suspense>

        {!isAuthPage && <BottomNav />}
      </div>
    </>
  );
}


// Android back button / edge-swipe gesture: without this listener
// Capacitor exits the app from any screen. Convention: close an open
// modal first, otherwise go back in router history, and only exit
// from the root (home / landing / login) screens.
function BackButtonHandler() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    let listener;
    CapacitorApp.addListener("backButton", ({ canGoBack }) => {
      const openModal = document.querySelector("[data-modal-open='true']");
      if (openModal) {
        window.dispatchEvent(new CustomEvent("app:back-close-modal"));
        return;
      }
      const rootPaths = ["/", "/login", "/register"];
      if (!rootPaths.includes(location.pathname) && (canGoBack || window.history.length > 1)) {
        navigate(-1);
      } else if (!rootPaths.includes(location.pathname)) {
        navigate("/");
      } else {
        CapacitorApp.exitApp();
      }
    }).then((handle) => { listener = handle; });
    return () => { listener?.remove(); };
  }, [navigate, location.pathname]);

  return null;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <BackButtonHandler />
        <ErrorBoundary><AppContent /></ErrorBoundary>
        <UsageGuard />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
