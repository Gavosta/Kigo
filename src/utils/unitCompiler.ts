import { Exercise, Lesson, SupportedLanguageId, Unit } from '../types';

/**
 * Compiles raw units for any language into hierarchical numbering:
 * Unité 1, Unité 1.1, Unité 1.2, ..., Unité 2, Unité 2.1, ...
 * Also enriches lessons with dictation & vocal challenges and inserts periodic
 * "Récapitulatif d'apprentissage" units that mix exercises seen up to that point.
 */
export function compileLanguageUnits(langId: SupportedLanguageId, rawUnits: Unit[]): Unit[] {
  if (!rawUnits.length) return [];

  const compiled: Unit[] = [];
  const seenExercisesPool: Exercise[] = [];

  // Group into hierarchical main/sub units in chunks of 3 (1, 1.1, 1.2, then 2, 2.1, 2.2...)
  let majorIndex = 1;
  let subIndex = 0;
  let recapCount = 0;

  rawUnits.forEach((rawUnit, idx) => {
    const unitCode = subIndex === 0 ? `${majorIndex}` : `${majorIndex}.${subIndex}`;

    // Enrich lessons so every unit includes extra dictation / vocal practice where helpful
    const enrichedLessons: Lesson[] = rawUnit.lessons.map((lesson, lIdx) => {
      const hasVocal = lesson.exercises.some((ex) => ex.type === 'dictation_vocal');
      const audioExercise = lesson.exercises.find((ex) => ex.promptAudioText);
      const extraExercises: Exercise[] = [];

      if (!hasVocal && audioExercise?.promptAudioText && lIdx === 0) {
        extraExercises.push({
          id: `${lesson.id}-vocal-auto`,
          type: 'dictation_vocal',
          question: 'Test vocal : répétez cette expression à voix haute après écoute',
          translation: audioExercise.translation,
          promptAudioText: audioExercise.promptAudioText,
          correctAnswer: audioExercise.promptAudioText,
          acceptableVariations: [
            audioExercise.promptAudioText.toLowerCase().replace(/[¿?¡!.,]/g, '').trim(),
          ],
          explanation: 'Entraînement oral intégré pour ancrer la prononciation naturelle.',
        });
      }

      const nextExercises = [...lesson.exercises, ...extraExercises];
      seenExercisesPool.push(...nextExercises);

      return {
        ...lesson,
        xpReward: Math.max(8, Math.min(24, Math.round((lesson.xpReward || 25) * 0.35))),
        exercises: nextExercises,
      };
    });

    const seqNum = compiled.length + 1;
    compiled.push({
      ...rawUnit,
      unitNumber: seqNum,
      unitCode,
      lessons: enrichedLessons,
    });

    // Advance hierarchical counter
    if (subIndex >= 2) {
      // Every 3 units (e.g. 1, 1.1, 1.2), insert a Periodic Learning Recap unit
      recapCount += 1;
      const recapCode = `${majorIndex}.R`;
      const recapSeqNum = compiled.length + 1;

      const sampled = buildMixedRecapExercises(seenExercisesPool, recapCount);
      if (sampled.length > 0) {
        const chunkSize = Math.ceil(sampled.length / 3);
        const partA = sampled.slice(0, chunkSize);
        const partB = sampled.slice(chunkSize, chunkSize * 2);
        const partC = sampled.slice(chunkSize * 2);
        const recapUnitId = `${langId}-recap-unit-${recapCount}`;

        const recapLessons: Lesson[] = [
          {
            id: `${recapUnitId}-l1`,
            unitId: recapUnitId,
            title: `Récapitulatif Mixte ${recapCode} (Lecture & Défis)`,
            description: 'Mélange de compréhension écrite, choix multiples et grammaire déjà vus.',
            icon: 'Sparkles',
            xpReward: 18,
            gemReward: 10,
            isChest: true,
            exercises: partA.map((ex, i) => ({ ...ex, id: `${recapUnitId}-a-${i}` })),
          },
        ];

        if (partB.length > 0) {
          recapLessons.push({
            id: `${recapUnitId}-l2`,
            unitId: recapUnitId,
            title: `Récapitulatif Dictée & Écoute ${recapCode}`,
            description: 'Dictées guidées, écoute active et associations de vocabulaire.',
            icon: 'Headphones',
            xpReward: 20,
            gemReward: 12,
            exercises: partB.map((ex, i) => ({ ...ex, id: `${recapUnitId}-b-${i}` })),
          });
        }

        if (partC.length > 0) {
          recapLessons.push({
            id: `${recapUnitId}-l3`,
            unitId: recapUnitId,
            title: `Épreuve Orale & Synthèse ${recapCode}`,
            description: 'Mélange de tests vocaux et restitution complète.',
            icon: 'Mic',
            xpReward: 22,
            gemReward: 14,
            exercises: partC.map((ex, i) => ({ ...ex, id: `${recapUnitId}-c-${i}` })),
          });
        }

        compiled.push({
          id: recapUnitId,
          unitNumber: recapSeqNum,
          unitCode: recapCode,
          isRecapUnit: true,
          title: `Récapitulatif d'apprentissage ${majorIndex}`,
          description: `Consolidation globale : un mélange complet des défis, lectures, dictées et tests vocaux pratiqués jusqu'ici.`,
          badge: '👑',
          color: 'amber',
          category: rawUnit.category,
          categoryLabel: `Récapitulatif · Palier ${majorIndex}`,
          sectionNumber: rawUnit.sectionNumber,
          requiredXp: rawUnit.requiredXp ? rawUnit.requiredXp + 20 : 0,
          unlockCostGems: 0,
          guidebook: {
            title: `Récapitulatif ${recapCode} : Consolidation active`,
            summary: `Ce module rassemble automatiquement des questions variées (lecture, dictée, grammaire, expression orale) issues de vos unités précédentes pour renforcer votre mémoire à long terme.`,
            keyPhrases: sampled
              .filter((e) => e.promptAudioText && e.translation)
              .slice(0, 5)
              .map((e) => ({
                phrase: e.promptAudioText || '',
                translation: e.translation || '',
                audioText: e.promptAudioText,
              })),
            grammarNotes: [
              'Alternance entre lecture, écoute active, dictée, remise en ordre et test vocal.',
              'Réussir ce récapitulatif renforce votre maîtrise sur l’ensemble des unités précédentes.',
            ],
          },
          lessons: recapLessons,
        });
      }

      majorIndex += 1;
      subIndex = 0;
    } else if (idx === rawUnits.length - 1 && seenExercisesPool.length >= 3) {
      // Ensure the end of smaller language tracks also finishes with a learning recap unit
      recapCount += 1;
      const recapCode = `${majorIndex}.R`;
      const recapSeqNum = compiled.length + 1;
      const sampled = buildMixedRecapExercises(seenExercisesPool, recapCount);
      const recapUnitId = `${langId}-recap-unit-final-${recapCount}`;

      compiled.push({
        id: recapUnitId,
        unitNumber: recapSeqNum,
        unitCode: recapCode,
        isRecapUnit: true,
        title: `Récapitulatif d'apprentissage ${majorIndex}`,
        description: `Bilan général : un mélange varié de tous les défis, lectures, dictées et expressions étudiés jusqu'ici.`,
        badge: '👑',
        color: 'amber',
        category: rawUnit.category,
        categoryLabel: `Récapitulatif · Bilan ${majorIndex}`,
        sectionNumber: rawUnit.sectionNumber,
        requiredXp: rawUnit.requiredXp ? rawUnit.requiredXp + 20 : 0,
        unlockCostGems: 0,
        lessons: [
          {
            id: `${recapUnitId}-l1`,
            unitId: recapUnitId,
            title: `Grand Récapitulatif ${recapCode}`,
            description: 'Mélange multi-défis des leçons précédentes.',
            icon: 'Sparkles',
            xpReward: 22,
            gemReward: 10,
            isChest: true,
            exercises: sampled.map((ex, i) => ({ ...ex, id: `${recapUnitId}-f-${i}` })),
          },
        ],
      });
    } else {
      subIndex += 1;
    }
  });

  return compiled;
}

function buildMixedRecapExercises(pool: Exercise[], seed: number): Exercise[] {
  if (!pool.length) return [];

  // Prefer diverse types across everything practiced so far
  const uniqueMap = new Map<string, Exercise>();
  pool.forEach((ex) => {
    const key = `${ex.type}:${ex.question}`;
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, ex);
    }
  });

  const unique = Array.from(uniqueMap.values());
  const byOrder = unique
    .map((ex, idx) => ({
      ex,
      score: ((idx * 7 + seed * 13) % 97),
    }))
    .sort((a, b) => a.score - b.score)
    .map((item) => item.ex);

  return byOrder.slice(0, Math.min(16, byOrder.length));
}
