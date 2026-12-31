import React from 'react';
import { BookOpen, Bot, Trophy, Target, User } from 'lucide-react';
import { sounds } from '../utils/audio';

export type TabType = 'learn' | 'ai_chat' | 'leaderboard' | 'quests' | 'shop_profile';

interface BottomNavBarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  hasUnclaimedQuests?: boolean;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onTabChange,
  hasUnclaimedQuests = false,
}) => {
  const tabs: { id: TabType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'learn', label: 'Apprendre', icon: BookOpen },
    { id: 'ai_chat', label: 'Tuteur', icon: Bot },
    { id: 'leaderboard', label: 'Ligue', icon: Trophy },
    { id: 'quests', label: 'Défis', icon: Target },
    { id: 'shop_profile', label: 'Profil', icon: User },
  ];

  return (
    <nav className="lg:hidden shrink-0 z-30 bg-slate-950/95 backdrop-blur-md border-t border-slate-800/90 pb-safe">
      <div className="max-w-2xl mx-auto px-2 py-1 grid grid-cols-5 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              type="button"
              onClick={() => {
                sounds.playTap();
                onTabChange(tab.id);
              }}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors duration-150 active:scale-95 cursor-pointer ${
                isActive
                  ? 'text-emerald-400 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 font-medium'
              }`}
            >
              {tab.id === 'quests' && hasUnclaimedQuests && (
                <span
                  aria-label="Récompense disponible"
                  className="absolute top-1.5 right-1/3 w-2 h-2 rounded-full bg-amber-400"
                />
              )}

              <div
                className={`px-3 py-1 rounded-lg transition-colors ${
                  isActive ? 'bg-emerald-500/15' : ''
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25px]' : 'stroke-[1.8px]'}`} />
              </div>
              <span className="text-[11px] leading-none whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
