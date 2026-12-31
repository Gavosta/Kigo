import React from 'react';
import {
  BookOpen,
  Bot,
  Target,
  User,
  CloudCheck,
  Cloud,
  RefreshCw,
} from 'lucide-react';
import type { TabType } from './BottomNavBar';
import { UserStats } from '../types';
import { calculateLevelInfo } from '../utils/levels';
import { sounds } from '../utils/audio';

interface DesktopSidebarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  hasUnclaimedQuests: boolean;
  stats: UserStats;
  isDriveConnected: boolean;
  hasPendingDriveSync: boolean;
  onDriveAction: () => void;
}

const NAV_ITEMS: {
  id: TabType;
  label: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'learn', label: 'Apprendre', shortcut: '1', icon: BookOpen },
  { id: 'ai_chat', label: 'Tuteur', shortcut: '2', icon: Bot },
  { id: 'quests', label: 'Défis', shortcut: '3', icon: Target },
  { id: 'shop_profile', label: 'Profil', shortcut: '4', icon: User },
];

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeTab,
  onTabChange,
  hasUnclaimedQuests,
  stats,
  isDriveConnected,
  hasPendingDriveSync,
  onDriveAction,
}) => {
  const levelInfo = calculateLevelInfo(stats.xp || 0);

  return (
    <aside
      aria-label="Navigation principale"
      className="hidden lg:flex flex-col shrink-0 w-56 bg-slate-950 border-r border-slate-800/90 select-none"
    >
      {/* Top brand header */}
      <div className="h-14 shrink-0 border-b border-slate-800/80 flex items-center px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/favicon-32x32.png"
            alt="Logo Kigo"
            className="h-7 w-7 rounded-lg object-cover shrink-0"
          />
          <span className="font-display font-extrabold tracking-tight text-white text-lg whitespace-nowrap">
            Kigo
          </span>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`sidebar-tab-${item.id}`}
              type="button"
              onClick={() => {
                sounds.playTap();
                onTabChange(item.id);
              }}
              className={`relative w-full min-h-[42px] rounded-xl flex items-center justify-between px-3 transition-colors duration-150 cursor-pointer ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-300 font-semibold border border-emerald-500/25'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent font-medium'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'stroke-[2.25px]' : ''}`} />
                <span className="text-sm truncate whitespace-nowrap">{item.label}</span>
              </span>
              <span className="text-[11px] font-mono text-slate-600 tabular-nums">
                {item.shortcut}
              </span>
              {item.id === 'quests' && hasUnclaimedQuests && (
                <span
                  aria-label="Récompense disponible"
                  className="absolute w-2 h-2 rounded-full bg-amber-400 right-8 top-1/2 -translate-y-1/2"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom utilities: Drive Sync, Level */}
      <div className="p-2.5 border-t border-slate-800/80 space-y-2">
        <button
          type="button"
          id="sidebar-drive-sync-btn"
          onClick={() => {
            sounds.playTap();
            onDriveAction();
          }}
          title={
            isDriveConnected
              ? hasPendingDriveSync
                ? 'Modifications locales à synchroniser sur Google Drive (Ctrl+S)'
                : 'Google Drive connecté — Synchroniser (Ctrl+S)'
              : 'Connecter Google Drive pour synchroniser'
          }
          className={`w-full min-h-[40px] rounded-xl border text-xs font-semibold transition flex items-center gap-2.5 px-3 cursor-pointer active:scale-95 ${
            isDriveConnected
              ? hasPendingDriveSync
                ? 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
              : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
          }`}
        >
          {isDriveConnected ? (
            hasPendingDriveSync ? (
              <RefreshCw className="w-4 h-4 shrink-0" />
            ) : (
              <CloudCheck className="w-4 h-4 shrink-0" />
            )
          ) : (
            <Cloud className="w-4 h-4 shrink-0 text-slate-400" />
          )}
          <span className="truncate whitespace-nowrap">
            {isDriveConnected
              ? hasPendingDriveSync
                ? 'Synchro en attente'
                : 'Drive connecté'
              : 'Connecter Drive'}
          </span>
        </button>

        <div className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200 tabular-nums">Niv. {stats.level}</span>
            <span className="text-violet-300 font-mono font-semibold tabular-nums">
              {stats.xp} XP
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-950 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(4, levelInfo.progressPercent))}%` }}
            />
          </div>
        </div>
      </div>
    </aside>
  );
};
