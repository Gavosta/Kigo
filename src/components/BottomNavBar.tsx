import React from 'react';
import { BookOpen, Bot, Trophy, Target, User, Sparkles } from 'lucide-react';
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
    { id: 'ai_chat', label: 'Kigo IA', icon: Bot },
    { id: 'leaderboard', label: 'Ligue', icon: Trophy },
    { id: 'quests', label: 'Quêtes', icon: Target },
    { id: 'shop_profile', label: 'Profil', icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 pb-safe">
      <div className="max-w-md mx-auto px-2 py-1.5 flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              onClick={() => {
                sounds.playTap();
                onTabChange(tab.id);
              }}
              className={`relative flex flex-col items-center justify-center py-1.5 px-3 rounded-2xl transition-all duration-200 active:scale-90 ${
                isActive
                  ? 'text-emerald-400 font-bold'
                  : 'text-slate-400 hover:text-slate-200 font-medium'
              }`}
            >
              {/* Highlight badge for AI tab */}
              {tab.id === 'ai_chat' && (
                <span className="absolute -top-1.5 right-1.5 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-500"></span>
                </span>
              )}

              {/* Unclaimed quest indicator */}
              {tab.id === 'quests' && hasUnclaimedQuests && (
                <span className="absolute -top-1 right-2.5 w-2 h-2 rounded-full bg-amber-400 animate-bounce" />
              )}

              <div
                className={`p-1 rounded-xl transition-all ${
                  isActive ? 'bg-emerald-500/15 scale-110' : ''
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
              </div>
              <span className="text-[10px] tracking-tight mt-0.5">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
