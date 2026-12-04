/**
 * Normalizes text to base letters by stripping diacritics/accents,
 * Arabic harakat, punctuation (including Spanish ¿ and ¡, CJK, Arabic),
 * and converting to lowercase.
 * Example: "¡Buenos días!" -> "buenos dias"
 * Example: "¿Cómo estás?" -> "como estas"
 * Example: "Café con leche" -> "cafe con leche"
 */
export function normalizeBaseText(text: string): string {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '') // Remove Latin accents & Arabic harakat
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()¿?¡!"'’«»。、？！「」『』؟،؛・…]/g, ' ') // Replace punctuation with space so merged punctuation doesn't glue words
    .replace(/\s+/g, ' ')
    .trim();
}

const CJK_REGEX = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/;

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
      // Damerau transposition check
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        curr[j] = Math.min(curr[j], prev[j - 2] + cost);
      }
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function wordsRoughlyMatch(uWord: string, tWord: string): boolean {
  if (uWord === tWord) return true;
  const minLen = Math.min(uWord.length, tWord.length);
  const maxLen = Math.max(uWord.length, tWord.length);

  // Very short words (1-2 chars like "no", "yo", "es", "en") must match strictly
  if (maxLen <= 2) return false;

  // Accept minor trailing conjugation/plural/gender ending omissions (e.g. "esta" vs "estas", "dias" vs "dia", "bueno" vs "buenos")
  if (minLen >= 3 && maxLen - minLen <= 2 && (tWord.startsWith(uWord) || uWord.startsWith(tWord))) {
    return true;
  }

  // Tolerate 1-char typo/substitution on words >= 4 chars (or 2-char on words >= 8 chars)
  const dist = levenshtein(uWord, tWord);
  if (maxLen >= 8 && dist <= 2) return true;
  if (maxLen >= 4 && dist <= 1) return true;

  return false;
}

function isFuzzyCandidateMatch(compactUser: string, compactTarget: string, isCjk: boolean): boolean {
  if (!compactUser || !compactTarget) return false;
  if (compactUser === compactTarget) return true;

  if (isCjk) {
    const noSpaceUser = compactUser.replace(/\s+/g, '');
    const noSpaceTarget = compactTarget.replace(/\s+/g, '');
    if (noSpaceUser === noSpaceTarget) return true;
    const maxLen = Math.max(noSpaceUser.length, noSpaceTarget.length);
    if (maxLen >= 5 && levenshtein(noSpaceUser, noSpaceTarget) <= 1) return true;
    return false;
  }

  const userWords = compactUser.split(' ').filter(Boolean);
  const targetWords = compactTarget.split(' ').filter(Boolean);

  if (userWords.length === targetWords.length && targetWords.length > 0) {
    const allWordsOk = targetWords.every((tWord, idx) => wordsRoughlyMatch(userWords[idx], tWord));
    if (allWordsOk) return true;
  }

  // Also check overall phrase similarity (handles merged contractions like "cest" vs "c est", or slight word slip in longer sentences)
  const noSpaceUser = compactUser.replace(/\s+/g, '');
  const noSpaceTarget = compactTarget.replace(/\s+/g, '');
  const maxLen = Math.max(noSpaceUser.length, noSpaceTarget.length);
  if (maxLen >= 4) {
    const dist = levenshtein(noSpaceUser, noSpaceTarget);
    const similarity = 1 - dist / maxLen;
    if (similarity >= 0.82 && dist <= Math.max(2, Math.floor(maxLen * 0.18))) {
      return true;
    }
  }

  return false;
}

/**
 * Checks if a user's input matches the target answer, accepting omitted accents,
 * punctuation, missing trailing plural/conjugation letters (e.g. "como esta" == "¿Cómo estás?"),
 * and minor 1-2 character typing slips.
 */
export function matchesBaseText(
  userInput: string,
  targetAnswer: string,
  acceptableVariations: string[] = []
): { isMatch: boolean; hadExactAccents: boolean; isMinorVariation: boolean } {
  const normalizedUser = normalizeBaseText(userInput);
  const normalizedTarget = normalizeBaseText(targetAnswer);

  const isCjk = CJK_REGEX.test(normalizedTarget);
  const compactUser = isCjk ? normalizedUser.replace(/\s+/g, '') : normalizedUser;
  const compactTarget = isCjk ? normalizedTarget.replace(/\s+/g, '') : normalizedTarget;

  const allNormalizedTargets = [
    compactTarget,
    ...acceptableVariations.map((v) => {
      const n = normalizeBaseText(v);
      return isCjk ? n.replace(/\s+/g, '') : n;
    }),
  ].filter(Boolean);

  const exactBaseMatch = allNormalizedTargets.some((t) => t === compactUser);
  const fuzzyMatch = !exactBaseMatch && allNormalizedTargets.some((t) => isFuzzyCandidateMatch(compactUser, t, isCjk));
  const isMatch = exactBaseMatch || fuzzyMatch;

  // Check if the user also included exact accents and punctuation
  const trimmedUser = userInput.trim().toLowerCase();
  const hadExactAccents = [targetAnswer, ...acceptableVariations].some(
    (t) => t.trim().toLowerCase() === trimmedUser
  );

  return {
    isMatch,
    hadExactAccents,
    isMinorVariation: isMatch && (!hadExactAccents || fuzzyMatch),
  };
}
