import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { updateUserProfile, createUserProfile } from '../../services/profile';

const AVATARS = ['#1F6B4A', '#B5442C', '#24506B', '#D9A441', '#22604B', '#8A5A33'];

export default function CompleteProfileForm() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [age, setAge] = useState(profile?.age || '');
  const [avatar, setAvatar] = useState(profile?.avatar || AVATARS[0]);
  const [parentEmail, setParentEmail] = useState(profile?.parentEmail || '');
  const [preferredLanguage, setPreferredLanguage] = useState(profile?.preferredLanguage || 'en');
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (profile) {
      if (!displayName && profile.displayName) setDisplayName(profile.displayName);
      if (!age && profile.age) setAge(profile.age);
      if (!parentEmail && profile.parentEmail) setParentEmail(profile.parentEmail);
      if (profile.avatar) setAvatar(profile.avatar);
      if (profile.preferredLanguage) setPreferredLanguage(profile.preferredLanguage);
    }
  }, [profile]);

  const validate = () => {
    const newErrors = {};
    if (!displayName.trim()) newErrors.displayName = "Name is required.";
    
    if (!age) newErrors.age = "Age is required.";
    else if (isNaN(age) || age < 3 || age > 18) newErrors.age = "Age must be between 3 and 18.";
    
    if (parentEmail && !/\S+@\S+\.\S+/.test(parentEmail)) {
      newErrors.parentEmail = "Parent email is invalid.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    
    try {
      setLoading(true);
      const profileData = {
        displayName,
        age: Number(age),
        avatar,
        parentEmail,
        preferredLanguage,
        profileComplete: true
      };
      
      if (!profile) {
        // First time (e.g. from Google Auth)
        await createUserProfile(user.id, {
          email: user.email,
          ...profileData
        });
      } else {
        await updateUserProfile(user.id, profileData);
      }
      
      await refreshProfile();
      
      // Delay navigation slightly so AuthContext state updates first
      setTimeout(() => {
        navigate('/');
      }, 100);
    } catch (err) {
      console.error(err);
      setErrors({ global: "Failed to save profile. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="surface-paper p-6 sm:p-8 rounded-[1.1rem] w-full max-w-lg mx-auto text-[#2E2118] placeholder:text-[var(--ink-2)] mt-6">
      <h2 className="font-paper text-[30px] font-black mb-2 text-center text-[#2E2118] placeholder:text-[var(--ink-2)]">Apni Profile Mukammal Karo</h2>
      <p className="text-center font-bold text-[#6B5B4A] mb-8">Bas chand cheezein, phir safar shuru.</p>
      
      {errors.global && <div className="bg-red-500/20 text-red-200 p-3 rounded-lg mb-4 text-sm">{errors.global}</div>}
      
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        
        {/* Avatar Picker */}
        <div>
          <label className="block text-sm font-medium mb-2">Apna rang chuno</label>
          <div className="flex flex-wrap gap-3 justify-center bg-[#F3E5C8] p-4 rounded-[1rem]">
            {AVATARS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => setAvatar(emoji)}
                aria-label={`Rang ${emoji}`}
                className={`h-14 w-14 rounded-full border-4 ${avatar === emoji ? 'border-[#10332F]' : 'border-transparent'}`}
                style={{ backgroundColor: emoji }}
              >
              </button>
            ))}
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Bache ka naam</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={`w-full px-4 py-3 rounded-xl bg-[#FFFDF4] border-2 ${errors.displayName ? 'border-red-400' : 'border-[#C8A86B]'} focus:outline-none focus:border-[#1F6B4A] text-[#2E2118] placeholder:text-[var(--ink-2)] font-bold`}
              placeholder="Ali"
            />
            {errors.displayName && <p className="text-[var(--red)] text-xs mt-1">{errors.displayName}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Umar</label>
            <input
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className={`w-full px-4 py-3 rounded-xl bg-[#FFFDF4] border-2 ${errors.age ? 'border-red-400' : 'border-[#C8A86B]'} focus:outline-none focus:border-[#1F6B4A] text-[#2E2118] placeholder:text-[var(--ink-2)] font-bold`}
              placeholder="8"
            />
            {errors.age && <p className="text-[var(--red)] text-xs mt-1">{errors.age}</p>}
          </div>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Zuban</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="radio" 
                name="language" 
                value="en" 
                checked={preferredLanguage === 'en'}
                onChange={() => setPreferredLanguage('en')}
                className="w-5 h-5 accent-[#1F6B4A]"
              />
              English
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="radio" 
                name="language" 
                value="ur" 
                checked={preferredLanguage === 'ur'}
                onChange={() => setPreferredLanguage('ur')}
                className="w-5 h-5 accent-[#1F6B4A]"
              />
              Urdu
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Walidain ka email (agar chaho)</label>
          <input
            type="email"
            value={parentEmail}
            onChange={(e) => setParentEmail(e.target.value)}
            className={`w-full px-4 py-3 rounded-xl bg-[#FFFDF4] border-2 ${errors.parentEmail ? 'border-red-400' : 'border-[#C8A86B]'} focus:outline-none focus:border-[#1F6B4A] text-[#2E2118] placeholder:text-[var(--ink-2)] font-bold`}
            placeholder="parent@email.com"
          />
          {errors.parentEmail && <p className="text-[var(--red)] text-xs mt-1">{errors.parentEmail}</p>}
        </div>
        
        <button
          type="submit"
          disabled={loading}
          className="btn-press big-thumb w-full bg-[#F5A623] text-[#10332F] py-4 disabled:opacity-50 mt-2"
        >
          {loading ? "Save ho raha hai…" : "Shuru Karo"}
        </button>
      </form>
    </div>
  );
}
