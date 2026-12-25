import { useState } from 'react';
import { ShoppingBag, Sparkles, Check, Lock, Star } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { updateUserProfile } from '../../services/profile';

export const SHOP_ITEMS = [
  // ── AVATARS ──
  { id: 'avatar-king', category: 'avatars', name: 'Royal King', emoji: '👑', cost: 100, desc: 'Rule the learning realm with majesty' },
  { id: 'avatar-hero', category: 'avatars', name: 'Superhero', emoji: '🦸', cost: 120, desc: 'Hero of truth and kindness' },
  { id: 'avatar-ninja', category: 'avatars', name: 'Shadow Ninja', emoji: '🥷', cost: 150, desc: 'Swift and focused scholar' },
  { id: 'avatar-astro', category: 'avatars', name: 'Cosmic Astronaut', emoji: '🚀', cost: 180, desc: 'Explore knowledge beyond the stars' },
  { id: 'avatar-lion', category: 'avatars', name: 'Golden Lion', emoji: '🦁', cost: 200, desc: 'Brave and wise leader' },
  { id: 'avatar-dragon', category: 'avatars', name: 'Mystic Dragon', emoji: '🐉', cost: 250, desc: 'Legendary power of wisdom' },
  { id: 'avatar-wizard', category: 'avatars', name: 'Spell Wizard', emoji: '🧙', cost: 300, desc: 'Master of Islamic vocabulary' },
  { id: 'avatar-moon', category: 'avatars', name: 'Crescent Guardian', emoji: '🌙', cost: 350, desc: 'Protector of sacred stories' },

  // ── GLOW FRAMES ──
  { id: 'frame-gold', category: 'frames', name: 'Golden Aura', icon: '🌟', cost: 150, desc: 'Shining gold profile halo', className: 'border-amber-400  ' },
  { id: 'frame-neon', category: 'frames', name: 'Cyber Neon', icon: '⚡', cost: 200, desc: 'Electric blue glowing border', className: 'border-cyan-400  ' },
  { id: 'frame-emerald', category: 'frames', name: 'Crescent Emerald', icon: '🌙', cost: 250, desc: 'Sacred green radiant glow', className: 'border-emerald-400  ' },
  { id: 'frame-noor', category: 'frames', name: 'Golden Noor', icon: '✨', cost: 300, desc: 'Warm golden ring of light', className: 'border-gold-400  ' },
  { id: 'frame-flame', category: 'frames', name: 'Flame Aura', icon: '🔥', cost: 400, desc: 'Blazing fire champion ring', className: 'border-rose-500  ' },

  // ── HERO TITLES ──
  { id: 'title-scholar', category: 'titles', name: 'Siraj Scholar', titleText: '✨ Siraj Scholar', cost: 80, desc: 'Dedicated seeker of knowledge' },
  { id: 'title-wizard', category: 'titles', name: 'Word Magic Wizard', titleText: '🪄 Word Wizard', cost: 150, desc: 'Master of vocabulary games' },
  { id: 'title-storyteller', category: 'titles', name: 'Master Storyteller', titleText: '📖 Master Storyteller', cost: 220, desc: 'Knows stories of all Prophets' },
  { id: 'title-guardian', category: 'titles', name: 'Quran Guardian', titleText: '🛡️ Quran Guardian', cost: 300, desc: 'Fluent reciter of Juz Amma' },
  { id: 'title-legend', category: 'titles', name: 'Legendary Hero', titleText: '👑 Legendary Hero', cost: 500, desc: 'Ultimate SIRAAJ Champion' }
];

export default function RewardShop() {
  const { user, profile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('avatars');
  const [purchasingId, setPurchasingId] = useState(null);
  const [celebrationMsg, setCelebrationMsg] = useState(null);

  const totalXp = profile?.xp || 0;
  const unlockedItems = profile?.unlockedItems || ['avatar-king', 'title-scholar'];
  const equippedFrame = profile?.equippedFrame || null;
  const equippedTitle = profile?.equippedTitle || '✨ Siraj Scholar';

  const items = SHOP_ITEMS.filter(item => item.category === activeTab);

  const handleUnlock = async (item) => {
    if (totalXp < item.cost) return;

    try {
      setPurchasingId(item.id);
      const newXp = totalXp - item.cost;
      const newUnlocked = [...newSet(unlockedItems), item.id];
      
      const updateData = {
        xp: newXp,
        unlockedItems: newUnlocked
      };

      // Automatically equip item upon purchase
      if (item.category === 'avatars') updateData.avatar = item.emoji;
      if (item.category === 'frames') updateData.equippedFrame = item.id;
      if (item.category === 'titles') updateData.equippedTitle = item.titleText;

      await updateUserProfile(user.id, updateData);
      
      // Update local storage backup
      if (user?.id) {
        localStorage.setItem(`userXp_${user.id}`, newXp);
      }

      await refreshProfile();
      setCelebrationMsg(`${item.name} unlock ho gaya!`);
      setTimeout(() => setCelebrationMsg(null), 3000);
    } catch (err) {
      console.error("Failed to purchase item:", err);
    } finally {
      setPurchasingId(null);
    }
  };

  const handleEquip = async (item) => {
    try {
      const updateData = {};
      if (item.category === 'avatars') updateData.avatar = item.emoji;
      if (item.category === 'frames') updateData.equippedFrame = equippedFrame === item.id ? null : item.id;
      if (item.category === 'titles') updateData.equippedTitle = equippedTitle === item.titleText ? null : item.titleText;

      await updateUserProfile(user.id, updateData);
      await refreshProfile();
    } catch (err) {
      console.error("Failed to equip item:", err);
    }
  };

  return (
    <div className="w-full">
      
      {/* Toast Celebration */}
      {celebrationMsg && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 bg-amber-400 text-slate-950 font-black px-6 py-3 rounded-full   text-sm md:text-base flex items-center gap-2">
          <Sparkles className="w-5 h-5 fill-current" />
          <span>{celebrationMsg}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-[var(--paper-2)] border-2 border-[var(--border)] p-6 md:p-8 rounded-3xl mb-8 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 ">
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-14 h-14 rounded-2xl bg-[#FFF1D6] border border-[var(--gold)] flex items-center justify-center text-[#8A5A00] dark:text-amber-300 ">
            <ShoppingBag size={32} />
          </div>
          <div>
            <h2 className="text-2xl md:text-3xl font-black text-[var(--ink)] tracking-tight flex items-center gap-2">
              XP Reward Shop
            </h2>
            <p className="text-xs md:text-sm text-[var(--ink-2)] font-medium mt-1">
              Redeem your hard-earned XP for cool avatars, glowing frames, and hero titles!
            </p>
          </div>
        </div>

        {/* Current XP Pill */}
        <div className="bg-[var(--night)] border-2 border-[var(--gold)] px-6 py-3 rounded-2xl flex items-center gap-3 shadow-xl shrink-0 relative z-10">
          <Star className="w-6 h-6 text-[#8A5A00] fill-[#F5A623] animate-spin-slow" />
          <div>
            <span className="text-[10px] text-[#FFF8E7] uppercase tracking-widest font-bold block">Your Balance</span>
            <span className="text-2xl font-black text-amber-300">{totalXp} <span className="text-xs font-bold text-[#8A5A00]">XP</span></span>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center justify-center gap-3 mb-8 bg-[var(--paper-2)] p-2 rounded-2xl border-2 border-[var(--border)] scroll-mt-28 max-w-md mx-auto">
        <button
          onClick={() => setActiveTab('avatars')}
          className={`flex-1 py-3 rounded-xl font-bold text-xs md:text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
            activeTab === 'avatars' 
              ? 'bg-amber-400 text-slate-950 ' 
              : 'text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--card)]'
          }`}
        >
          Avatars
        </button>
        <button
          onClick={() => setActiveTab('frames')}
          className={`flex-1 py-3 rounded-xl font-bold text-xs md:text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
            activeTab === 'frames' 
              ? 'bg-amber-400 text-slate-950 ' 
              : 'text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--card)]'
          }`}
        >
          Frames
        </button>
        <button
          onClick={() => setActiveTab('titles')}
          className={`flex-1 py-3 rounded-xl font-bold text-xs md:text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
            activeTab === 'titles' 
              ? 'bg-amber-400 text-slate-950 ' 
              : 'text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--card)]'
          }`}
        >
          Titles
        </button>
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => {
          const isUnlocked = unlockedItems.includes(item.id);
          const isEquipped = 
            (item.category === 'avatars' && profile?.avatar === item.emoji) ||
            (item.category === 'frames' && equippedFrame === item.id) ||
            (item.category === 'titles' && equippedTitle === item.titleText);

          const canAfford = totalXp >= item.cost;

          return (
            <div
              key={item.id}
              className={`relative bg-[var(--card)] border-2 rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 group overflow-hidden ${
                isEquipped 
                  ? 'border-[var(--gold)] bg-[#FFF6DE]' 
                  : isUnlocked 
                  ? 'border-[var(--green)] hover:-translate-y-1' 
                  : 'border-[var(--border)] hover:border-[var(--mgold)]'
              }`}
            >
              {/* Top Badge */}
              <div className="flex justify-between items-start mb-4">
                {isEquipped ? (
                  <span className="bg-amber-400 text-slate-950 text-[10px] font-black uppercase px-3 py-1 rounded-full ">
                    Equipped
                  </span>
                ) : isUnlocked ? (
                  <span className="bg-[#E4EFE2] text-[#146C4E] border border-[#146C4E] text-[10px] font-bold uppercase px-3 py-1 rounded-full flex items-center gap-1">
                    <Check size={12} /> Owned
                  </span>
                ) : (
                  <span className="bg-[var(--paper-2)] text-[var(--ink-2)] border border-[var(--border)] text-[10px] font-bold uppercase px-3 py-1 rounded-full flex items-center gap-1">
                    <Lock size={12} /> Locked
                  </span>
                )}

                <div className="flex items-center gap-1 bg-[#FFF1D6] border border-[var(--gold)] px-3 py-1 rounded-full">
                  <Star size={12} className="text-[#8A5A00] fill-[#F5A623]" />
                  <span className="text-xs font-bold text-[#8A5A00]">{item.cost} XP</span>
                </div>
              </div>

              {/* Display Icon / Avatar / Frame Preview */}
              <div className="my-4 flex flex-col items-center justify-center">
                {item.category === 'avatars' && (
                  <div className="w-24 h-24 rounded-full bg-[var(--paper-2)] border-2 border-[var(--border)] flex items-center justify-center text-5xl shadow-2xl group-hover:scale-110 transition-transform duration-300">
                    {item.emoji}
                  </div>
                )}

                {item.category === 'frames' && (
                  <div className={`w-24 h-24 rounded-full bg-[var(--paper-2)] border-4 flex items-center justify-center text-4xl shadow-2xl transition-transform duration-300 group-hover:scale-110 ${item.className}`}>
                    {profile?.avatar || '⭐'}
                  </div>
                )}

                {item.category === 'titles' && (
                  <div className="w-full py-4 bg-[var(--paper-2)] border border-[var(--border)] rounded-2xl flex items-center justify-center text-center shadow-inner group-hover:scale-105 transition-transform duration-300">
                    <span className="text-lg font-black text-palm-800 dark:text-gold-300 bg-amber-200 tracking-wide">
                      {item.titleText}
                    </span>
                  </div>
                )}

                <h3 className="text-lg font-black text-[var(--ink)] mt-4 text-center">{item.name}</h3>
                <p className="text-xs text-[var(--ink-2)] text-center font-medium mt-1 leading-relaxed px-2">
                  {item.desc}
                </p>
              </div>

              {/* Action Button */}
              <div className="mt-4 pt-4 border-t border-[var(--border)]">
                {isUnlocked ? (
                  <button
                    onClick={() => handleEquip(item)}
                    className={`w-full py-3 rounded-2xl font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
                      isEquipped 
                        ? 'bg-[var(--paper-2)] text-[var(--ink)] hover:bg-[var(--paper)] border border-[var(--border)]' 
                        : 'bg-[var(--green)] hover:bg-[#0F5A40] text-white hover:scale-105'
                    }`}
                  >
                    {isEquipped ? 'Unequip' : 'Equip Item'}
                  </button>
                ) : (
                  <button
                    onClick={() => handleUnlock(item)}
                    disabled={!canAfford || purchasingId === item.id}
                    className={`w-full py-3 rounded-2xl font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
                      canAfford 
                        ? 'bg-amber-400 hover:scale-105 text-slate-950 ' 
                        : 'bg-[var(--paper-2)] text-[var(--ink-2)] cursor-not-allowed border border-[var(--border)]'
                    }`}
                  >
                    {purchasingId === item.id ? (
                      'Unlocking...'
                    ) : canAfford ? (
                      <><Sparkles size={16} /> Unlock for {item.cost} XP</>
                    ) : (
                      <><Lock size={16} /> Need {item.cost - totalXp} More XP</>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function newSet(arr) {
  return Array.from(new Set(arr));
}
