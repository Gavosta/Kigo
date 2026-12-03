/** URL de base de l'API Kigo (vide = même origine, utile en dev web). */
export const API_BASE_URL: string = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
