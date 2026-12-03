/**
 * Normalizes text to base letters by stripping diacritics/accents,
 * punctuation (including Spanish ¿ and ¡), and converting to lowercase.
 * Example: "¡Buenos días!" -> "buenos dias"
 * Example: "¿Cómo estás?" -> "como estas"
 * Example: "Café con leche" -> "cafe con leche"
 */
export function normalizeBaseText(text: string): string {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics/accents
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()¿?¡!"'’«»]/g, '') // Remove punctuation
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks if a user's input matches the target answer using base letters
 */
export function matchesBaseText(
  userInput: string,
  targetAnswer: string,
  acceptableVariations: string[] = []
): { isMatch: boolean; hadExactAccents: boolean } {
  const normalizedUser = normalizeBaseText(userInput);
  const normalizedTarget = normalizeBaseText(targetAnswer);

  const targets = [targetAnswer, ...acceptableVariations];
  const isMatch =
    normalizedUser === normalizedTarget ||
    acceptableVariations.some((variation) => normalizeBaseText(variation) === normalizedUser);

  // Check if the user also included exact accents and punctuation
  const trimmedUser = userInput.trim();
  const hadExactAccents = targets.some(
    (t) => t.trim().toLowerCase() === trimmedUser.toLowerCase()
  );

  return {
    isMatch,
    hadExactAccents,
  };
}
