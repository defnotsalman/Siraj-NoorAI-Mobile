import { createContext, useState, useEffect } from 'react';
import { supabase } from '../supabase/supabaseClient';
import { getUserProfile } from '../services/profile';
import { checkAndUpdateStreak } from '../utils/streak';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const fetchProfile = async (uid) => {
    try {
      const data = await Promise.race([
        getUserProfile(uid),
        new Promise((resolve) => setTimeout(() => resolve(null), 8000)),
      ]);
      setProfile(data);
      if (data && uid) {
        checkAndUpdateStreak({ id: uid }, data, null);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      setProfile(null);
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    // Check active session. Never let the app hang on the loading spinner:
    // if Supabase is slow/unreachable, stop loading after 8s (the auth-state
    // listener below will still pick the session up when it arrives).
    let settled = false;
    const stopLoading = () => {
      if (settled) return;
      settled = true;
      setLoadingAuth(false);
      setLoadingProfile(false);
    };
    const timer = setTimeout(stopLoading, 8000);
    supabase.auth.getSession().then(({ data: { session } }) => {
      clearTimeout(timer);
      settled = true;
      setUser(session?.user ?? null);
      setLoadingAuth(false);

      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setLoadingProfile(false);
      }
    }).catch((error) => {
      console.error("Error checking session:", error);
      clearTimeout(timer);
      stopLoading();
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setProfile(null);
        setLoadingProfile(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Realtime Profile Subscription
  useEffect(() => {
    let profileSubscription = null;

    if (user) {
      profileSubscription = supabase
        .channel('custom-update-channel')
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'users', filter: `id=eq.${user.id}` },
          (payload) => {
            setProfile(payload.new);
          }
        )
        .subscribe();
    }

    return () => {
      if (profileSubscription) {
        supabase.removeChannel(profileSubscription);
      }
    };
  }, [user]);

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id); // Supabase uses .id, Firebase used .uid
    }
  };

  const loading = loadingAuth || loadingProfile;

  return (
    <AuthContext.Provider value={{ user, profile, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
