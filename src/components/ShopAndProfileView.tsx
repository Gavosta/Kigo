import React, { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
import {
  ShoppingBag,
  Shield,
  Heart,
  Zap,
  Crown,
  User,
  Flame,
  Award,
  BookOpen,
  Sparkles,
  Check,
  RotateCcw,
  CloudCheck,
  RefreshCw,
  Download,
  Upload,
  Globe2,
  Lock,
  Mail,
  Trophy,
  AlertTriangle,
  History,
  Clock,
  ChevronRight,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { UserStats, ShopItem, SupportedLanguageId, LessonHistoryEntry } from '../types';
import { SHOP_ITEMS, SUPPORTED_LANGUAGES, UNITS_DATA } from '../data/learningData';
import { sounds, speakText } from '../utils/audio';
import { calculateLevelInfo } from '../utils/levels';
import { LevelProgressionModal } from './LevelProgressionModal';
import { LessonHistoryModal } from './LessonHistoryModal';
import { calculateLessonHistoryStats, formatHistoryDate } from '../utils/lessonHistory';

interface ShopAndProfileViewProps {
  stats: UserStats;
  completedLessonsCount: number;
  lessonHistory?: LessonHistoryEntry[];
  onBuyItem: (item: ShopItem) => void;
  onResetProgress: () => void;
  onForceSync?: () => void;
  onImportBackup?: (jsonStr: string) => boolean;
  onOpenAccountModal?: () => void;
}

export const ShopAndProfileView: React.FC<ShopAndProfileViewProps> = ({
  stats,
  completedLessonsCount,
  lessonHistory = [],
  onBuyItem,
  onResetProgress,
  onForceSync,
  onImportBackup,
  onOpenAccountModal,
}) => {
  const [activeTab, setActiveTab] = useState<'shop' | 'profile'>('shop');
  const [dailyTip, setDailyTip] = useState<{ phrase: string; phonetic: string; meaning: string; context: string } | null>(null);
  const [purchaseSuccess, setPurchaseSuccess] = useState<string | null>(null);
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [showLevelModal, setShowLevelModal] = useState<boolean>(false);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState<boolean>(false);
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [importJsonText, setImportJsonText] = useState<string>('');

  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.id === stats.selectedLanguage) || SUPPORTED_LANGUAGES[0];
  const levelInfo = calculateLevelInfo(stats.xp);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/daily-tip?language=${encodeURIComponent(currentLang.name)}`)
      .then((res) => res.json())
      .then((data) => setDailyTip(data))
      .catch(() => {});
  }, [currentLang.name]);

  const handlePurchase = (item: ShopItem) => {
    if (stats.gems < item.cost) {
      sounds.playIncorrect();
      alert("Pas assez de gemmes Kigo ! Complétez des leçons ou des quêtes pour en gagner.");
      return;
    }

    sounds.playVictory();
    confetti({
      particleCount: 45,
      spread: 60,
      origin: { y: 0.6 },
      colors: ['#06b6d4', '#f59e0b', '#10b981'],
    });

    onBuyItem(item);
    setPurchaseSuccess(item.id);
    setTimeout(() => setPurchaseSuccess(null), 2500);
  };

  const handleManualSync = () => {
    sounds.playTap();
    if (onForceSync) onForceSync();
    setSyncToast('Compte et accomplissements synchronisés avec succès ! ☁️');
    setTimeout(() => setSyncToast(null), 3500);
  };

  const handleExportBackup = () => {
    sounds.playTap();
    try {
      const backupData = {
        stats,
        lessonHistory,
        exportDate: new Date().toISOString(),
        version: '1.0',
      };
      const jsonStr = JSON.stringify(backupData, null, 2);
      navigator.clipboard.writeText(jsonStr);
      setSyncToast('Sauvegarde copiée dans le presse-papier ! Vous pouvez aussi la conserver en lieu sûr.');
      setTimeout(() => setSyncToast(null), 4000);
    } catch {
      alert("Impossible de copier automatiquement.");
    }
  };

  const handleExecuteImport = () => {
    if (!importJsonText.trim()) return;
    if (onImportBackup) {
      const success = onImportBackup(importJsonText);
      if (success) {
        setShowImportModal(false);
        setSyncToast('Compte restauré avec succès !');
        setTimeout(() => setSyncToast(null), 3000);
      } else {
        alert('Format de sauvegarde JSON invalide.');
      }
    }
  };

  return (
    <div className="flex flex-col max-w-xl mx-auto bg-slate-950 pb-20">
      {/* Switcher Tab */}
      <div className="p-4 bg-slate-900 border-b border-slate-800">
        <div className="grid grid-cols-2 gap-1 bg-slate-800 p-1 rounded-2xl border border-slate-700">
          <button
            id="tab-shop-switch-btn"
            onClick={() => {
              sounds.playTap();
              setActiveTab('shop');
            }}
            className={`py-1.5 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
              activeTab === 'shop'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Boutique Kigo</span>
          </button>

          <button
            id="tab-profile-switch-btn"
            onClick={() => {
              sounds.playTap();
              setActiveTab('profile');
            }}
            className={`py-1.5 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
              activeTab === 'profile'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Mon Profil</span>
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4 flex-1">
        {activeTab === 'shop' ? (
          <>
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-black text-slate-300 uppercase tracking-wider">
                Améliorations & Équipements
              </span>
              <span className="text-xs font-black text-cyan-400">
                Solde : {stats.gems} 💎
              </span>
            </div>

            <div className="space-y-3">
              {SHOP_ITEMS.map((item) => {
                const canAfford = stats.gems >= item.cost;
                const isBought = purchaseSuccess === item.id;

                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400 shrink-0">
                        {item.icon === 'Shield' && <Shield className="w-5 h-5 text-cyan-400" />}
                        {item.icon === 'Heart' && <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />}
                        {item.icon === 'Zap' && <Zap className="w-5 h-5 text-amber-400 fill-amber-400" />}
                        {item.icon === 'Crown' && <Crown className="w-5 h-5 text-amber-300" />}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">{item.title}</h4>
                        <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <button
                      id={`buy-item-btn-${item.id}`}
                      onClick={() => handlePurchase(item)}
                      className={`px-3 py-2 rounded-xl text-xs font-black shrink-0 transition active:scale-95 flex items-center gap-1.5 ${
                        isBought
                          ? 'bg-emerald-500 text-slate-950'
                          : canAfford
                          ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20'
                          : 'bg-slate-800 text-slate-500 opacity-60'
                      }`}
                    >
                      {isBought ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Acheté !</span>
                        </>
                      ) : (
                        <>
                          <span>{item.cost}</span>
                          <span>💎</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          /* Profile & Stats */
          <div className="space-y-4">
            {/* Profile Card */}
            <div className="p-4 rounded-3xl bg-gradient-to-b from-slate-800 to-slate-900 border border-slate-700/80 text-center relative overflow-hidden">
              <div className="w-16 h-16 mx-auto rounded-full overflow-hidden border-2 border-emerald-400 ring-4 ring-emerald-400/20 mb-2 relative">
                <img
                  src={stats.avatar}
                  alt={stats.username}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <h3 className="text-sm font-black text-white">{stats.username}</h3>
              <p className="text-xs text-slate-300 mt-0.5 font-bold">
                Niveau {levelInfo.level} : {levelInfo.title} • Ligue {stats.league}
              </p>
              <div className="flex items-center justify-center gap-1.5 mt-1">
                <span className="text-xs">{levelInfo.categoryBadge}</span>
                <span className="text-[11px] text-emerald-400 font-bold">
                  Catégorie {levelInfo.categoryName}
                </span>
              </div>

              {/* Level XP Bar */}
              <div className="mt-3 p-2.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-1 text-left">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-slate-400">Vers Niveau {levelInfo.level + 1}</span>
                  <span className="font-black text-indigo-300">{levelInfo.progressPercent}% ({levelInfo.xpToNextLevel} XP restant)</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full transition-all"
                    style={{ width: `${levelInfo.progressPercent}%` }}
                  />
                </div>
              </div>

              {/* View all levels button */}
              <button
                id="profile-view-levels-btn"
                onClick={() => setShowLevelModal(true)}
                className="mt-2 w-full py-1.5 px-3 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <Trophy className="w-3.5 h-3.5 text-indigo-400" />
                <span>Voir l'échelle des 25+ niveaux (Débutant à Expert)</span>
              </button>

              {/* Stats badges */}
              <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-700/60">
                <div className="p-2 rounded-xl bg-slate-900/60">
                  <div className="flex items-center justify-center gap-1 text-amber-400 text-xs font-bold">
                    <Flame className="w-3.5 h-3.5 fill-amber-400" />
                    <span>{stats.streak} j</span>
                  </div>
                  <span className="text-[10px] text-slate-400">Série</span>
                </div>

                <div className="p-2 rounded-xl bg-slate-900/60">
                  <div className="flex items-center justify-center gap-1 text-violet-400 text-xs font-bold">
                    <Zap className="w-3.5 h-3.5 fill-violet-400" />
                    <span>{stats.xp}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">Total XP</span>
                </div>

                <div className="p-2 rounded-xl bg-slate-900/60">
                  <div className="flex items-center justify-center gap-1 text-emerald-400 text-xs font-bold">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{completedLessonsCount}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">Leçons</span>
                </div>
              </div>
            </div>

            {/* Lesson History Preview Card */}
            <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 space-y-3.5 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                    <History className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white flex items-center gap-1.5">
                      <span>Historique des Leçons</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-800 text-indigo-300 border border-slate-700">
                        {lessonHistory.length}
                      </span>
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      Dernières leçons complétées et scores obtenus
                    </p>
                  </div>
                </div>

                <button
                  id="open-lesson-history-btn"
                  onClick={() => {
                    sounds.playTap();
                    setShowHistoryModal(true);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center gap-1 transition active:scale-95"
                >
                  <span>Voir tout</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Mini Stats row */}
              {(() => {
                const hStats = calculateLessonHistoryStats(lessonHistory);
                return (
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/80">
                      <div className="text-xs font-black text-white">{hStats.total}</div>
                      <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Leçons</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/80">
                      <div className="text-xs font-black text-cyan-400">{hStats.averageScore}%</div>
                      <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Moyenne</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/80">
                      <div className="text-xs font-black text-emerald-400">{hStats.perfectCount} ✨</div>
                      <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">100% Parfait</div>
                    </div>
                  </div>
                );
              })()}

              {/* Preview of latest 3 lessons */}
              <div className="space-y-2">
                {lessonHistory.length === 0 ? (
                  <div className="p-3 rounded-2xl bg-slate-950/50 border border-slate-800/60 text-center py-4">
                    <p className="text-xs text-slate-400 font-medium">
                      Aucune leçon complétée pour l'instant.
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Complétez des leçons pour suivre vos dates et scores de précision !
                    </p>
                  </div>
                ) : (
                  lessonHistory.slice(0, 3).map((item) => {
                    const dateInfo = formatHistoryDate(item.completedAt);
                    const isPerfect = item.isPerfect || item.score === 100;
                    return (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-2xl bg-slate-950/60 border border-slate-800/70 flex items-center justify-between gap-3 text-xs hover:border-slate-700 transition"
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span className="text-base shrink-0">{item.languageFlag || '🌐'}</span>
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate text-xs leading-snug">
                              {item.lessonTitle}
                            </div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                              <span>{dateInfo.relative}</span>
                              {item.unitTitle && (
                                <>
                                  <span className="text-slate-600">•</span>
                                  <span className="truncate max-w-[120px]">{item.unitTitle}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                              isPerfect
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : item.score >= 80
                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {isPerfect ? '100% ✨' : `${item.score}%`}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {lessonHistory.length > 0 && (
                <button
                  id="view-all-lesson-history-btn"
                  onClick={() => {
                    sounds.playTap();
                    setShowHistoryModal(true);
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-750 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
                >
                  <History className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Consulter tout l'historique ({lessonHistory.length} leçons)</span>
                </button>
              )}
            </div>

            {/* Account Synchronization & Cloud Backup Status Card */}
            <div className="p-4 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-900/90 border border-slate-800 space-y-3.5 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <CloudCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white">Synchronisation du Compte</h4>
                    <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Sauvegarde Cloud active • Aucune perte de données
                    </span>
                  </div>
                </div>

                <button
                  id="force-sync-btn"
                  onClick={handleManualSync}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Synchroniser</span>
                </button>
              </div>

              {/* User email info & Reconnect switcher */}
              <div className="p-2.5 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-slate-300 min-w-0">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold text-slate-200 truncate">{stats.email || 'Beauparlant224@gmail.com'}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
                    Connecté
                  </span>
                  {onOpenAccountModal && (
                    <button
                      id="profile-reconnect-account-btn"
                      onClick={() => {
                        sounds.playTap();
                        onOpenAccountModal();
                      }}
                      className="text-[11px] px-2.5 py-1 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 font-bold border border-cyan-500/30 transition active:scale-95"
                    >
                      Changer / Reconnecter
                    </button>
                  )}
                </div>
              </div>

              {/* Backup / Restore Controls */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  id="export-backup-btn"
                  onClick={handleExportBackup}
                  className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-750 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Exporter sauvegarde</span>
                </button>

                <button
                  id="import-backup-btn"
                  onClick={() => setShowImportModal(true)}
                  className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-750 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
                >
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  <span>Restaurer compte</span>
                </button>
              </div>
            </div>

            {/* Multi-language Accomplishments Grid (Reassuring user that progress is saved per language) */}
            <div className="p-4 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe2 className="w-4 h-4 text-cyan-400" />
                  <h4 className="text-xs font-black text-white">Accomplissements par Langue</h4>
                </div>
                <span className="text-[10px] text-slate-400 font-bold">
                  {SUPPORTED_LANGUAGES.length} langues suivies
                </span>
              </div>

              <p className="text-[11px] text-slate-400">
                Vos progrès dans chaque langue sont mémorisés de façon indépendante et permanente.
              </p>

              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const lessonsForThisLang = stats.completedLessonsByLang?.[lang.id]?.length || 
                    (lang.id === stats.selectedLanguage ? completedLessonsCount : 0);
                  const isCurrent = stats.selectedLanguage === lang.id;
                  const totalUnits = (UNITS_DATA[lang.id] || []).length;

                  return (
                    <div
                      key={lang.id}
                      className={`p-2.5 rounded-2xl border transition text-xs ${
                        isCurrent
                          ? 'bg-emerald-500/10 border-emerald-500/30'
                          : 'bg-slate-950/60 border-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-base">{lang.flag}</span>
                        {isCurrent && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-black">
                            Actif
                          </span>
                        )}
                      </div>
                      <div className="font-bold text-slate-200 truncate">{lang.name}</div>
                      <div className="text-[10px] text-slate-400 flex items-center justify-between mt-0.5">
                        <span>{lessonsForThisLang} leçons</span>
                        <span>{totalUnits} unités</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Daily Expression / Proverb card from API */}
            {dailyTip && (
              <div className="p-3.5 rounded-2xl bg-indigo-950/40 border border-indigo-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-black text-indigo-400 tracking-wide flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Citation du Jour en {currentLang.name}
                  </span>
                  <button
                    onClick={() => speakText(dailyTip.phrase, stats.selectedLanguage)}
                    className="text-xs text-indigo-300 hover:text-white"
                  >
                    🔊 Écouter
                  </button>
                </div>

                <div className="text-sm font-black text-white leading-snug">
                  "{dailyTip.phrase}"
                </div>
                <div className="text-xs text-indigo-300 italic">
                  Signification : {dailyTip.meaning}
                </div>
                <p className="text-[11px] text-slate-400">{dailyTip.context}</p>
              </div>
            )}

            {/* Dedicated Profile Reset Card */}
            <div className="p-4 rounded-3xl bg-rose-950/20 border border-rose-500/25 space-y-2.5">
              <div className="flex items-center gap-2 text-rose-400">
                <AlertTriangle className="w-4 h-4" />
                <h4 className="text-xs font-black">Réinitialisation du Profil</h4>
              </div>
              <p className="text-[11px] text-slate-400">
                Vous souhaitez recommencer l'aventure au tout début (Niveau 0, 0 XP) ? Vous pouvez réinitialiser votre profil à tout moment.
              </p>
              <button
                id="reset-profile-to-level0-btn"
                onClick={() => setShowResetConfirmModal(true)}
                className="w-full py-2.5 px-3 rounded-2xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 hover:text-rose-200 text-xs font-bold flex items-center justify-center gap-2 transition active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser mon profil au Niveau 0</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Sync Toast Notification */}
      {syncToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-emerald-600 text-white font-bold text-xs shadow-2xl flex items-center gap-2 animate-in fade-in zoom-in-95">
          <CloudCheck className="w-4 h-4" />
          <span>{syncToast}</span>
        </div>
      )}

      {/* Import Backup Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-700 p-5 space-y-4">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-amber-400" />
              <span>Restaurer une sauvegarde</span>
            </h3>
            <p className="text-xs text-slate-400">
              Collez ici le JSON de sauvegarde préalablement exporté pour récupérer l'ensemble de vos statistiques et accomplissements.
            </p>
            <textarea
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder="Collez ici votre JSON..."
              rows={5}
              className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-3 py-1.5 rounded-xl text-xs text-slate-400 hover:text-slate-200"
              >
                Annuler
              </button>
              <button
                onClick={handleExecuteImport}
                className="px-4 py-1.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs hover:bg-cyan-400"
              >
                Restaurer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Level Progression Modal */}
      {showLevelModal && (
        <LevelProgressionModal
          xp={stats.xp}
          onClose={() => setShowLevelModal(false)}
        />
      )}

      {/* Reset Confirmation Modal */}
      {/* Reset confirmation modal */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-rose-500/40 p-5 space-y-4 shadow-2xl animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-white">
                Réinitialiser au Niveau 0 ?
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Votre profil sera remis à <strong className="text-emerald-400">0 XP</strong> et au <strong className="text-indigo-300">Niveau 0 (Novice Initié)</strong>. Vos leçons terminées seront réinitialisées afin de pouvoir redémarrer depuis le début.
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1 text-left text-[11px] text-slate-400">
              <div className="flex items-center justify-between">
                <span>Niveau après remise à zéro :</span>
                <span className="font-bold text-emerald-400">Niveau 0 (0 XP)</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Statut ligue :</span>
                <span className="font-bold text-amber-400">Bronze</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Vies (Cœurs) :</span>
                <span className="font-bold text-rose-400">5 cœurs</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Gemmes :</span>
                <span className="font-bold text-cyan-400">50 gemmes</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                id="cancel-reset-modal-btn"
                onClick={() => setShowResetConfirmModal(false)}
                className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold text-xs transition"
              >
                Annuler
              </button>
              <button
                id="confirm-reset-profile-btn"
                onClick={() => {
                  setShowResetConfirmModal(false);
                  onResetProgress();
                  setSyncToast("Profil remis à zéro : Vous êtes au Niveau 0 (0 XP) !");
                  setTimeout(() => setSyncToast(null), 3500);
                }}
                className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition shadow-lg shadow-rose-900/30 active:scale-95"
              >
                Confirmer la remise à zéro
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Lesson History Modal */}
      {showHistoryModal && (
        <LessonHistoryModal
          history={lessonHistory}
          currentLanguageId={stats.selectedLanguage}
          onClose={() => setShowHistoryModal(false)}
        />
      )}
    </div>
  );
};
