import React, { useEffect, useState } from 'react';
import {
  Trophy,
  Users,
  Flame,
  Zap,
  Clock,
  UserPlus,
  Search,
  Check,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { FriendLeaderboardUser, LeaderboardSubTab, UserStats } from '../types';
import { sounds } from '../utils/audio';

interface LeaderboardViewProps {
  stats: UserStats;
  leaderboard: FriendLeaderboardUser[];
  onAddFriend: (name: string) => void;
  onSendCheer: (userId: string) => void;
  initialTab?: LeaderboardSubTab;
  onSubTabChange?: (tab: LeaderboardSubTab) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  stats,
  leaderboard,
  onAddFriend,
  onSendCheer,
  initialTab = 'league',
  onSubTabChange,
}) => {
  const [activeTab, setActiveTab] = useState<LeaderboardSubTab>(initialTab);
  const [newFriendName, setNewFriendName] = useState('');
  const [showAddSuccess, setShowAddSuccess] = useState(false);
  const [cheeredUsers, setCheeredUsers] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const sortedUsers = [...leaderboard].sort((a, b) => b.xp - a.xp);
  const friendsOnly = sortedUsers.filter((u) => u.isFriend);
  const visibleUsers = activeTab === 'league' ? sortedUsers : friendsOnly;

  const handleCheerClick = (userId: string) => {
    sounds.playVictory();
    setCheeredUsers((prev) => ({ ...prev, [userId]: true }));
    onSendCheer(userId);

    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#f59e0b', '#10b981', '#3b82f6'],
    });
  };

  const handleAddFriendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFriendName.trim()) return;

    sounds.playGems();
    onAddFriend(newFriendName.trim());
    setNewFriendName('');
    setShowAddSuccess(true);
    setTimeout(() => setShowAddSuccess(false), 2500);
  };

  return (
    <div className="w-full lg:grid lg:grid-cols-12 gap-5 items-start pb-8">
      <div className="lg:col-span-4 space-y-4 mb-5 lg:mb-0">
      {/* En-tête de ligue */}
      <div className="rounded-3xl bg-slate-900/90 border border-slate-800/90 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-white">
                Ligue d'{stats.league}
              </h1>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Division 1 · Fin dans 2j 14h</span>
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-800">
            <span className="text-[11px] font-semibold text-slate-400">
              Bonus podium (Top 3)
            </span>
            <span className="text-sm font-extrabold text-amber-300 tabular-nums">
              +50 XP
            </span>
          </div>
        </div>

        {/* Sélecteur Ligue / Amis */}
        <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
          <button
            id="tab-league-switch"
            onClick={() => {
              sounds.playTap();
              setActiveTab('league');
              onSubTabChange?.('league');
            }}
            className={`min-h-[44px] py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'league'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>Classement</span>
          </button>

          <button
            id="tab-friends-switch"
            onClick={() => {
              sounds.playTap();
              setActiveTab('friends');
              onSubTabChange?.('friends');
            }}
            className={`min-h-[44px] py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'friends'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Amis ({friendsOnly.length})</span>
          </button>
        </div>
      </div>

      {/* Ajout d'ami */}
      <form onSubmit={handleAddFriendSubmit} className="rounded-3xl bg-slate-900/90 border border-slate-800/90 p-4 space-y-2.5">
        <div className="text-xs font-bold text-slate-200">Ajouter un ami</div>
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              id="search-friend-input"
              value={newFriendName}
              onChange={(e) => setNewFriendName(e.target.value)}
              placeholder="Prénom ou pseudo..."
              className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
            />
          </div>
          <button
            type="submit"
            id="submit-add-friend-btn"
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 active:scale-95 transition cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Ajouter</span>
          </button>
        </div>
        {showAddSuccess && (
          <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-1.5">
            <Check className="w-4 h-4" />
            <span>Ami ajouté à votre cercle Kigo !</span>
          </div>
        )}
      </form>
      </div>

      <div className="lg:col-span-8 space-y-3">
      {/* Indication zone de promotion */}
      {activeTab === 'league' && (
        <div className="flex items-center justify-between text-xs font-semibold text-emerald-400 px-1">
          <span>Zone de promotion · Top 3</span>
          <span className="text-slate-400">Vers Ligue Saphir</span>
        </div>
      )}

      {/* Liste du classement */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
        {visibleUsers.map((user, idx) => {
          const rank = idx + 1;
          const isTop3 = rank <= 3;
          const isCurrentUser = user.isCurrentUser;
          const hasCheered = cheeredUsers[user.id];

          return (
            <div
              key={user.id}
              className={`p-3.5 sm:p-4 rounded-2xl border transition ${
                isCurrentUser
                  ? 'bg-slate-900 border-amber-500/50'
                  : 'bg-slate-900/85 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 tabular-nums ${
                      rank === 1
                        ? 'bg-amber-400 text-slate-950'
                        : rank === 2
                        ? 'bg-slate-300 text-slate-950'
                        : rank === 3
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-950 border border-slate-800 text-slate-400'
                    }`}
                  >
                    {rank}
                  </div>

                  <img
                    src={user.avatar}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className={`w-10 h-10 rounded-full object-cover border-2 shrink-0 ${
                      isCurrentUser
                        ? 'border-amber-400'
                        : isTop3
                        ? 'border-amber-500/60'
                        : 'border-slate-700'
                    }`}
                  />

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-white truncate">
                        {user.name}
                      </span>
                      {isCurrentUser && (
                        <span className="text-[11px] font-bold text-amber-300 shrink-0">
                          · Vous
                        </span>
                      )}
                    </div>
                    {user.statusText && (
                      <p className="text-xs text-slate-400 truncate">{user.statusText}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 text-right shrink-0">
                  <div>
                    <div className="text-sm font-extrabold text-violet-300 flex items-center justify-end gap-1 tabular-nums">
                      <Zap className="w-3.5 h-3.5 text-violet-400" />
                      <span>{user.xp} XP</span>
                    </div>
                    <div className="text-xs text-amber-400 font-semibold flex items-center justify-end gap-1 tabular-nums">
                      <Flame className="w-3 h-3" />
                      <span>{user.streak} j</span>
                    </div>
                  </div>

                  {!isCurrentUser && user.isFriend && (
                    <button
                      id={`cheer-btn-${user.id}`}
                      onClick={() => handleCheerClick(user.id)}
                      disabled={hasCheered}
                      title="Encourager"
                      className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 flex items-center gap-1 cursor-pointer ${
                        hasCheered
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      <span>🙌</span>
                      <span className="tabular-nums">
                        {(user.cheersReceived || 0) + (hasCheered ? 1 : 0)}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {user.recentActivity && (
                <div className="mt-2.5 pt-2 border-t border-slate-800/70 text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">{user.recentActivity}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
};
