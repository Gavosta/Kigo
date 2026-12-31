import React from 'react';
import {
  BookOpen,
  Bot,
  Trophy,
  Target,
  User,
  PanelLeftClose,
  PanelLeftOpen,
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
  collapsed: boolean;
  onToggleCollapse: () => void;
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
  { id: 'leaderboard', label: 'Ligue', shortcut: '3', icon: Trophy },
  { id: 'quests', label: 'Défis', shortcut: '4', icon: Target },
  { id: 'shop_profile', label: 'Profil', shortcut: '5', icon: User },
];

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeTab,
  onTabChange,
  collapsed,
  onToggleCollapse,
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
      className={`hidden lg:flex flex-col shrink-0 bg-slate-950 border-r border-slate-800/90 transition-[width] duration-200 ease-out select-none ${
        collapsed ? 'w-[70px]' : 'w-56'
      }`}
    >
      {/* Top brand & collapse button */}
      <div
        className={`h-14 shrink-0 border-b border-slate-800/80 flex items-center ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        {!collapsed && (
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
        )}
        <button
          type="button"
          id="toggle-sidebar-btn"
          onClick={() => {
            sounds.playTap();
            onToggleCollapse();
          }}
          title={collapsed ? 'Déplier la barre latérale (Ctrl+B)' : 'Replier la barre latérale (Ctrl+B)'}
          className="w-9 h-9 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 flex items-center justify-center transition cursor-pointer shrink-0"
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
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
              title={collapsed ? `${item.label} (Ctrl+${item.shortcut})` : undefined}
              className={`relative w-full min-h-[42px] rounded-xl flex items-center transition-colors duration-150 cursor-pointer ${
                collapsed ? 'justify-center px-0' : 'justify-between px-3'
              } ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-300 font-semibold border border-emerald-500/25'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent font-medium'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'stroke-[2.25px]' : ''}`} />
                {!collapsed && <span className="text-sm truncate whitespace-nowrap">{item.label}</span>}
              </span>
              {!collapsed && (
                <span className="text-[11px] font-mono text-slate-600 tabular-nums">
                  {item.shortcut}
                </span>
              )}
              {item.id === 'quests' && hasUnclaimedQuests && (
                <span
                  aria-label="Récompense disponible"
                  className={`absolute w-2 h-2 rounded-full bg-amber-400 ${
                    collapsed ? 'top-2 right-2' : 'right-8 top-1/2 -translate-y-1/2'
                  }`}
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
          className={`w-full min-h-[40px] rounded-xl border text-xs font-semibold transition flex items-center cursor-pointer active:scale-95 ${
            collapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
          } ${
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
          {!collapsed && (
            <span className="truncate whitespace-nowrap">
              {isDriveConnected
                ? hasPendingDriveSync
                  ? 'Synchro en attente'
                  : 'Drive connecté'
                : 'Connecter Drive'}
            </span>
          )}
        </button>

        {!collapsed ? (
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
        ) : (
          <div
            title={`Niveau ${stats.level} · ${stats.xp} XP`}
            className="h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-xs font-bold text-emerald-400 tabular-nums"
          >
            {stats.level}
          </div>
        )}
      </div>
    </aside>
  );
};
