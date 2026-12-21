import { useEffect, useRef, useState } from 'react';
import { Achievement } from '../types';

export function useAppToasts() {
  const [autoSaveToast, setAutoSaveToast] = useState<string | null>(null);
  const [unlockedAchievementQueue, setUnlockedAchievementQueue] = useState<Achievement[]>([]);
  const [currentAchievementCelebration, setCurrentAchievementCelebration] = useState<Achievement | null>(null);
  const [achievementToast, setAchievementToast] = useState<Achievement | null>(null);

  const toastTimeoutRef = useRef<number | null>(null);
  const achievementToastTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
      if (achievementToastTimeoutRef.current !== null) {
        window.clearTimeout(achievementToastTimeoutRef.current);
      }
    };
  }, []);

  const triggerAutoSaveToast = (msg = 'Progression enregistrée sur cet appareil') => {
    setAutoSaveToast(msg);
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => {
      setAutoSaveToast(null);
      toastTimeoutRef.current = null;
    }, 2500);
  };

  const triggerAchievementToast = (ach: Achievement) => {
    setAchievementToast(ach);
    if (achievementToastTimeoutRef.current !== null) {
      window.clearTimeout(achievementToastTimeoutRef.current);
    }
    achievementToastTimeoutRef.current = window.setTimeout(() => {
      setAchievementToast(null);
      achievementToastTimeoutRef.current = null;
    }, 6500);
  };

  const enqueueAchievements = (newlyUnlocked: Achievement[]) => {
    if (newlyUnlocked.length === 0) return;
    setUnlockedAchievementQueue((q) => [...q, ...newlyUnlocked]);
    setCurrentAchievementCelebration((c) => c || newlyUnlocked[0]);
    triggerAchievementToast(newlyUnlocked[0]);
  };

  const handleClaimAchievementCelebration = () => {
    setUnlockedAchievementQueue((prev) => {
      const remaining = prev.slice(1);
      setCurrentAchievementCelebration(remaining[0] || null);
      return remaining;
    });
  };

  const handleCloseAchievementCelebration = () => {
    setCurrentAchievementCelebration(null);
    setUnlockedAchievementQueue([]);
  };

  return {
    autoSaveToast,
    triggerAutoSaveToast,
    achievementToast,
    setAchievementToast,
    currentAchievementCelebration,
    unlockedAchievementQueue,
    setCurrentAchievementCelebration,
    triggerAchievementToast,
    enqueueAchievements,
    handleClaimAchievementCelebration,
    handleCloseAchievementCelebration,
  };
}
