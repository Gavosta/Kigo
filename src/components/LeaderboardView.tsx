import React, { useState } from 'react';
import {
  Trophy,
  Users,
  Flame,
  Zap,
  Clock,
  UserPlus,
  Search,
  Check,
  Award,
  Sparkles,
  HeartHandshake,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { FriendLeaderboardUser, UserStats } from '../types';
import { sounds } from '../utils/audio';

interface LeaderboardViewProps {
  stats: UserStats;
  leaderboard: FriendLeaderboardUser[];
  onAddFriend: (name: string) => void;
  onSendCheer: (userId: string) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  stats,
  leaderboard,
  onAddFriend,
  onSendCheer,
}) => {
  const [activeTab, setActiveTab] = useState<'league' | 'friends'>('league');
  const [newFriendName, setNewFriendName] = useState('');
  const [showAddSuccess, setShowAddSuccess] = useState(false);
  const [cheeredUsers, setCheeredUsers] = useState<Record<string, boolean>>({});

  // Sort leaderboard by XP
  const sortedUsers = [...leaderboard].sort((a, b) => b.xp - a.xp);
  const friendsOnly = sortedUsers.filter((u) => u.isFriend);

  const handleCheerClick = (userId: string) => {
    sounds.playVictory();
    setCheeredUsers((prev) => ({ ...prev, [userId]: true }));
    onSendCheer(userId);

    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#f59e0b', '#ec4899', '#3b82f6'],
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
    <div className="flex flex-col max-w-xl mx-auto bg-slate-950 pb-20">
      {/* Top League Banner */}
      <div className="bg-gradient-to-b from-amber-950/40 via-slate-900 to-slate-900 border-b border-slate-800 p-4 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Trophy className="w-5 h-5 fill-amber-400" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white flex items-center gap-1.5">
                Ligue d'{stats.league}
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold">
                  Division 1
                </span>
              </h2>
              <div className="flex items-center gap-1 text-[11px] text-slate-400">
                <Clock className="w-3 h-3 text-slate-400" />
                <span>Fin dans 2j 14h</span>
              </div>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Récompense Top 3</span>
            <span className="text-xs font-black text-cyan-400">+150 💎</span>
          </div>
        </div>

        {/* Tab switchers: Ligue / Amis */}
        <div className="grid grid-cols-2 gap-1 bg-slate-800/80 p-1 rounded-2xl border border-slate-700/60">
          <button
            id="tab-league-switch"
            onClick={() => {
              sounds.playTap();
              setActiveTab('league');
            }}
            className={`py-1.5 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
              activeTab === 'league'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Classement Ligue</span>
          </button>

          <button
            id="tab-friends-switch"
            onClick={() => {
              sounds.playTap();
              setActiveTab('friends');
            }}
            className={`py-1.5 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
              activeTab === 'friends'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Mes Amis ({friendsOnly.length})</span>
          </button>
        </div>
      </div>

      {/* Main List Area */}
      <div className="p-4 space-y-3 flex-1">
        {/* Friends search/add input when in friends tab */}
        {activeTab === 'friends' && (
          <form onSubmit={handleAddFriendSubmit} className="space-y-2 mb-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  id="search-friend-input"
                  value={newFriendName}
                  onChange={(e) => setNewFriendName(e.target.value)}
                  placeholder="Ajouter un ami par prénom ou pseudo..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>
              <button
                type="submit"
                id="submit-add-friend-btn"
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 active:scale-95 transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Ajouter</span>
              </button>
            </div>
            {showAddSuccess && (
              <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>Ami ajouté à votre cercle Kigo ! 🎉</span>
              </div>
            )}
          </form>
        )}

        {/* Promotion Zone Tag in League tab */}
        {activeTab === 'league' && (
          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400 px-1">
            <span>🚀 ZONE DE PROMOTION (TOP 3)</span>
            <span>Vers Ligue Saphir</span>
          </div>
        )}

        {/* User cards */}
        {(activeTab === 'league' ? sortedUsers : friendsOnly).map((user, idx) => {
          const rank = idx + 1;
          const isTop3 = rank <= 3;
          const isCurrentUser = user.isCurrentUser;
          const hasCheered = cheeredUsers[user.id];

          return (
            <div
              key={user.id}
              className={`p-3 rounded-2xl border transition-all ${
                isCurrentUser
                  ? 'bg-slate-900 border-amber-500/40 ring-1 ring-amber-500/30 shadow-md'
                  : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {/* Rank badge */}
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs ${
                      rank === 1
                        ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/30'
                        : rank === 2
                        ? 'bg-slate-300 text-slate-950'
                        : rank === 3
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {rank}
                  </div>

                  {/* Avatar */}
                  <div className="relative">
                    <img
                      src={user.avatar}
                      alt={user.name}
                      referrerPolicy="no-referrer"
                      className={`w-10 h-10 rounded-full object-cover border-2 ${
                        isCurrentUser
                          ? 'border-amber-400 ring-2 ring-amber-400/20'
                          : isTop3
                          ? 'border-amber-500/60'
                          : 'border-slate-700'
                      }`}
                    />
                    {isCurrentUser && (
                      <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-amber-500 rounded-full border border-slate-950 flex items-center justify-center text-[8px] font-black text-slate-950">
                        ★
                      </span>
                    )}
                  </div>

                  {/* User info */}
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-white">
                        {user.name}
                      </span>
                      {isCurrentUser && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-amber-500/20 text-amber-300 font-black">
                          TOI
                        </span>
                      )}
                    </div>
                    {user.statusText && (
                      <p className="text-[11px] text-slate-400 line-clamp-1">{user.statusText}</p>
                    )}
                  </div>
                </div>

                {/* Score & Streak / Cheer */}
                <div className="flex items-center gap-3 text-right">
                  <div>
                    <div className="text-xs font-black text-violet-400 flex items-center justify-end gap-1">
                      <Zap className="w-3.5 h-3.5 fill-violet-400" />
                      <span>{user.xp} XP</span>
                    </div>
                    <div className="text-[10px] text-amber-400 font-bold flex items-center justify-end gap-0.5">
                      <Flame className="w-3 h-3 fill-amber-400" />
                      <span>{user.streak} j</span>
                    </div>
                  </div>

                  {/* Cheer button for friends */}
                  {!isCurrentUser && user.isFriend && (
                    <button
                      id={`cheer-btn-${user.id}`}
                      onClick={() => handleCheerClick(user.id)}
                      disabled={hasCheered}
                      title="Envoyer un high-five"
                      className={`p-2 rounded-xl text-xs font-bold transition active:scale-90 flex items-center gap-1 ${
                        hasCheered
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      <span>🙌</span>
                      <span className="text-[10px]">{(user.cheersReceived || 0) + (hasCheered ? 1 : 0)}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Recent activity notice */}
              {user.recentActivity && (
                <div className="mt-2 pt-2 border-t border-slate-800/80 text-[10px] text-slate-400 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>{user.recentActivity}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
