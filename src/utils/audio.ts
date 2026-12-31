/**
 * Effets sonores (Web Audio API) + synthèse vocale 100 % locale, sans serveur :
 * - APK Android : moteur vocal natif du téléphone (plugin Java KigoVoice)
 * - Navigateur web : Web Speech API
 * Si la voix d'une langue n'est pas installée sur le téléphone, un évènement
 * `kigo-tts-missing` est émis (affiché par <TtsMissingBanner/>) avec un bouton d'installation.
 */

import { Capacitor, registerPlugin } from '@capacitor/core';
import { API_BASE_URL } from './api';

export const GOOGLE_TTS_STORE_URL = 'https://play.google.com/store/apps/details?id=com.google.android.tts';

// Plugin natif Kigo (Java, ajouté par le workflow Android) : parle avec le moteur vocal du téléphone
// et ouvre les réglages de voix. Aucun paquet npm externe n'est nécessaire.
interface KigoVoicePlugin {
  speak(options: { text: string; lang?: string; rate?: number; pitch?: number }): Promise<void>;
  stop(): Promise<void>;
  getLanguages(): Promise<{ languages: string[] }>;
  openVoiceSettings(): Promise<void>;
}
const KigoVoice = registerPlugin<KigoVoicePlugin>('KigoVoice');

export type VoiceGender = 'female' | 'male';

export interface KigoVoiceOption {
  id: string;
  label: string;
  gender: VoiceGender;
  tone: string;
}

export const KIGO_BUILTIN_VOICES: KigoVoiceOption[] = [
  { id: 'Kore', label: 'Clara (Femme)', gender: 'female', tone: 'Claire & chaleureuse' },
  { id: 'Zephyr', label: 'Camille (Femme)', gender: 'female', tone: 'Douce & fluide' },
  { id: 'Charon', label: 'Marc (Homme)', gender: 'male', tone: 'Posée & grave' },
  { id: 'Fenrir', label: 'Lucas (Homme)', gender: 'male', tone: 'Dynamique & claire' },
  { id: 'Puck', label: 'Léo (Homme)', gender: 'male', tone: 'Enjouée & expressive' },
];

export interface InAppVoiceSettings {
  gender: VoiceGender;
  voiceId: string;
  overrideVoiceURI?: string;
}

const VOICE_SETTINGS_KEY = 'kigo_inapp_voice_settings_v2';
const VOICE_PREFS_KEY = 'kigo_speech_voice_preferences_v1';
const SOUND_FX_KEY = 'kigo_sound_effects_enabled_v1';

let soundEffectsEnabledCache: boolean | null = null;

export function isSoundEffectsEnabled(): boolean {
  if (soundEffectsEnabledCache !== null) return soundEffectsEnabledCache;
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(SOUND_FX_KEY) : null;
    soundEffectsEnabledCache = raw === null ? true : raw !== 'false';
  } catch {
    soundEffectsEnabledCache = true;
  }
  return soundEffectsEnabledCache;
}

export function setSoundEffectsEnabled(enabled: boolean): void {
  soundEffectsEnabledCache = Boolean(enabled);
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SOUND_FX_KEY, soundEffectsEnabledCache ? 'true' : 'false');
    }
  } catch {
    // ignore
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;

  getContext(): AudioContext | null {
    if (!isSoundEffectsEnabled()) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    this.getContext();
  }

  playCorrect() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const playTone = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    playTone(523.25, now, 0.12);
    playTone(659.25, now + 0.08, 0.14);
    playTone(783.99, now + 0.16, 0.22);
  }

  playIncorrect() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(140, now + 0.25);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playVictory() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [
      { freq: 440, time: 0, dur: 0.1 },
      { freq: 554.37, time: 0.1, dur: 0.1 },
      { freq: 659.25, time: 0.2, dur: 0.12 },
      { freq: 880, time: 0.32, dur: 0.35 },
    ];

    notes.forEach(({ freq, time, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + time);

      gain.gain.setValueAtTime(0.001, now + time);
      gain.gain.exponentialRampToValueAtTime(0.25, now + time + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + time + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + time);
      osc.stop(now + time + dur);
    });
  }

  playGems() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, now);
    osc.frequency.exponentialRampToValueAtTime(1318.51, now + 0.15);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playTap() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.04);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

export const sounds = new SoundEngine();

export function getInAppVoiceSettings(): InAppVoiceSettings {
  try {
    const raw = localStorage.getItem(VOICE_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<InAppVoiceSettings>;
      const gender: VoiceGender = parsed.gender === 'male' ? 'male' : 'female';
      const validVoice = KIGO_BUILTIN_VOICES.find((v) => v.id === parsed.voiceId && v.gender === gender);
      return {
        gender,
        voiceId: validVoice ? validVoice.id : gender === 'male' ? 'Charon' : 'Kore',
      };
    }
  } catch {
    // ignore
  }
  return { gender: 'female', voiceId: 'Kore' };
}

export function setInAppVoiceSettings(settings: InAppVoiceSettings): void {
  try {
    localStorage.setItem(VOICE_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function getVoicePreferences(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(VOICE_PREFS_KEY) || '{}');
  } catch {
    return {};
  }
}

export function setVoicePreference(languageId: string, voiceURI: string, gender?: VoiceGender): void {
  try {
    const prefs = getVoicePreferences();
    if (gender) {
      prefs[`${languageId}:${gender}`] = voiceURI;
    } else {
      prefs[languageId] = voiceURI;
    }
    localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function setAllVoicePreferences(prefs: Record<string, string>): void {
  try {
    if (!prefs || typeof prefs !== 'object') return;
    localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function getAvailableSpeechVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices();
}

let speechRequestId = 0;

export const TTS_MISSING_EVENT = 'kigo-tts-missing';

function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function unlockMobileAudio(): void {
  if (typeof window === 'undefined') return;
  sounds.unlock();
}

if (typeof window !== 'undefined') {
  const onceUnlock = () => unlockMobileAudio();
  window.addEventListener('pointerdown', onceUnlock, { passive: true });
  window.addEventListener('touchstart', onceUnlock, { passive: true });
}

let activeServerAudio: HTMLAudioElement | null = null;
const serverTtsCache = new Map<string, string>();
const MAX_TTS_CACHE_ITEMS = 100;

let serverTtsStatus: 'unknown' | 'available' | 'unavailable' = 'unknown';
let serverTtsCheckedAt = 0;
let serverTtsCheckPromise: Promise<boolean> | null = null;
const SERVER_TTS_RETRY_MS = 30_000;

const LANG_BCP47_MAP: Record<string, string> = {
  es: 'es-ES',
  en: 'en-US',
  ja: 'ja-JP',
  it: 'it-IT',
  de: 'de-DE',
  fr: 'fr-FR',
  pt: 'pt-BR',
  zh: 'zh-CN',
  ar: 'ar-SA',
  ru: 'ru-RU',
  ko: 'ko-KR',
  nl: 'nl-NL',
};

const MALE_VOICE_HINT_RE =
  /\b(male|homme|man|men|masculin|david|mark|daniel|thomas|pablo|carlos|diego|jorge|alvaro|mateo|sergio|manuel|rafael|pedro|alejandro|javier|luca|matteo|marco|giovanni|alessandro|andrea|lorenzo|stefan|hans|conrad|florian|felix|lukas|jonas|max|paul|henri|remy|antoine|julien|nicolas|olivier|sebastien|benoit|mathieu|kenji|hiro|keita|otohiko|ichio|jun|hyunwoo|minho|jihoon|guilherme|antonio|thiago|bruno|dmitry|ivan|pavel|yuri|hamed|tariq|omar|khaled|maarten|bram|daan|guy|ryan|andrew|brian|christopher|eric|liam|william|james|oliver|george|arthur|adam|aaron|reed|eddy|rocko|albert|martin|rishi|gordon|leo|noah|theo)\b/i;
const FEMALE_VOICE_HINT_RE =
  /\b(female|femme|woman|women|feminin|zira|samantha|victoria|susan|aria|jenny|ava|emma|zoe|allison|karen|kate|serena|fiona|moira|tessa|monica|paulina|elena|lucia|laura|elvira|carmen|sofia|valentina|maria|isabel|paloma|marisol|helena|paola|alice|federica|elsa|isabella|giulia|chiara|silvia|beatrice|anna|katrin|amala|hedda|vicki|katja|marlene|petra|sabine|marie|julie|denise|amelie|audrey|vivienne|hortense|chloe|camille|sophie|celine|claire|sarah|kyoko|haruka|nanami|luciana|francisca|camila|leticia|yuna|sunhi|jiyeon|seoyeon|svetlana|milena|katya|irina|zariyah|salma|leila|amira|fatima|colette|fenna|lotte|sandy|shelley|xiaoxiao|huihui|yaoyao|lili|tingting|meijia)\b/i;

const NEURAL_VOICE_RE = /\b(natural|neural|wavenet|studio|multilingual|hd|online)\b/i;
const PREMIUM_APPLE_RE = /\b(premium|enhanced|siri|samantha|am[eé]lie|audrey|thomas|m[oó]nica|paulina|jorge|federica|luca|anna|kyoko|yuna|luciana)\b/i;
const ROBOTIC_VOICE_RE = /\b(espeak|festival|mbrola|compact|sapi|desktop|sam|fred|ralph|trinoids|zarvox|whisper|bells|boing|bubbles|cellos|deranged|good news|bad news|hysterical|organ|pipe|albert|jester)\b/i;

export function sanitizeTextForSpeech(raw: string): string {
  return raw
    // Strip emojis & pictographs so TTS never reads "smiling face" aloud
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, ' ')
    // Strip markdown formatting symbols
    .replace(/[`*_~#>]+/g, '')
    // Keep link text only
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Remove bare URLs
    .replace(/https?:\/\/\S+/gi, '')
    // Clean duplicate spaces and normalize punctuation spacing
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,.;:!?])([^\s\d"'»”’)\]])/g, '$1 $2')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function getBcp47ForLang(langCode: string): { normalizedCode: string; baseCode: string; bcp47: string } {
  const normalizedCode = String(langCode || 'es').trim().toLowerCase().replace('_', '-');
  const baseCode = normalizedCode.split('-')[0];
  const bcp47 = LANG_BCP47_MAP[normalizedCode] || LANG_BCP47_MAP[baseCode] || normalizedCode;
  return { normalizedCode, baseCode, bcp47 };
}

function isRemoteGoogleVoiceWithoutGender(voice: SpeechSynthesisVoice | null | undefined): boolean {
  if (!voice?.name) return false;
  return (
    /\bgoogle\b/i.test(voice.name) &&
    voice.localService === false &&
    !MALE_VOICE_HINT_RE.test(voice.name) &&
    !FEMALE_VOICE_HINT_RE.test(voice.name)
  );
}

function scoreNaturalVoice(
  voice: SpeechSynthesisVoice,
  normalizedCode: string,
  bcp47: string,
  gender: VoiceGender
): number {
  const name = voice.name || '';
  const lang = (voice.lang || '').toLowerCase().replace('_', '-');
  const target = bcp47.toLowerCase();
  let score = 0;

  // Priority #1: match requested gender so toggling Voix Femme <-> Voix Homme genuinely switches voices!
  let detected: VoiceGender | null =
    MALE_VOICE_HINT_RE.test(name) && !FEMALE_VOICE_HINT_RE.test(name)
      ? 'male'
      : FEMALE_VOICE_HINT_RE.test(name) && !MALE_VOICE_HINT_RE.test(name)
      ? 'female'
      : null;

  // Desktop Chrome's unnamed remote "Google <lang>" voices are female and IGNORE utterance.pitch!
  // Deprioritize them for male selection so a real male voice (or pitch-capable local voice) wins.
  const isUnnamedRemoteGoogle = isRemoteGoogleVoiceWithoutGender(voice);
  if (isUnnamedRemoteGoogle && !detected) {
    detected = 'female';
  }

  if (detected === gender) score += 260;
  else if (detected !== null && detected !== gender) score -= 260;

  // Priority #2: within the same gender tier, prefer neural / natural / Google / Apple enhanced voices
  if (NEURAL_VOICE_RE.test(name)) score += 120;
  if (/online\s*\(natural\)/i.test(name)) score += 45;
  if (/\bgoogle\b/i.test(name)) score += 80;
  if (PREMIUM_APPLE_RE.test(name)) score += 55;
  if (voice.localService === false && !ROBOTIC_VOICE_RE.test(name)) score += 20;

  // When no exact gender match exists, prefer local voices (which actually respect pitch!)
  if (voice.localService === true && gender === 'male' && detected !== 'male') {
    score += 40;
  }

  // Penalize robotic legacy synthesizers within the same gender tier (never overriding a real gender match)
  if (ROBOTIC_VOICE_RE.test(name)) score -= 90;

  // Exact locale match beats regional fallback
  if (lang === target || lang === normalizedCode) score += 28;
  else if (lang.startsWith(target.split('-')[0] + '-')) score += 12;

  return score;
}

export function getRankedVoicesForLanguage(
  langCode: string,
  gender: VoiceGender = getInAppVoiceSettings().gender
): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return [];

  const { normalizedCode, baseCode, bcp47 } = getBcp47ForLang(langCode);
  const matching = voices.filter((v) => {
    const vl = (v.lang || '').toLowerCase().replace('_', '-');
    return vl === bcp47.toLowerCase() || vl === normalizedCode || vl.startsWith(baseCode + '-') || vl === baseCode;
  });

  return [...matching].sort(
    (a, b) => scoreNaturalVoice(b, normalizedCode, bcp47, gender) - scoreNaturalVoice(a, normalizedCode, bcp47, gender)
  );
}

export function detectVoiceGender(voice: SpeechSynthesisVoice | null | undefined): VoiceGender | null {
  const name = voice?.name || '';
  if (!name) return null;
  if (MALE_VOICE_HINT_RE.test(name) && !FEMALE_VOICE_HINT_RE.test(name)) return 'male';
  if (FEMALE_VOICE_HINT_RE.test(name) && !MALE_VOICE_HINT_RE.test(name)) return 'female';
  if (isRemoteGoogleVoiceWithoutGender(voice)) return 'female';
  return null;
}

export function getBestNaturalVoice(
  langCode: string,
  gender: VoiceGender = getInAppVoiceSettings().gender,
  overrideVoiceURI?: string
): SpeechSynthesisVoice | null {
  const ranked = getRankedVoicesForLanguage(langCode, gender);
  if (!ranked.length) return null;

  if (overrideVoiceURI) {
    const direct = ranked.find((v) => v.voiceURI === overrideVoiceURI);
    if (direct) return direct;
  }

  const { normalizedCode, baseCode } = getBcp47ForLang(langCode);
  const preferences = getVoicePreferences();
  // Scope manual overrides by gender so toggling Femme <-> Homme always switches voices!
  const genderSpecificURI =
    preferences[`${normalizedCode}:${gender}`] || preferences[`${baseCode}:${gender}`];
  if (genderSpecificURI) {
    const preferred = ranked.find((v) => v.voiceURI === genderSpecificURI);
    if (preferred) return preferred;
  }

  return ranked[0];
}

export function isVoiceQualityNatural(voice: SpeechSynthesisVoice | null | undefined): boolean {
  if (!voice?.name) return false;
  return (NEURAL_VOICE_RE.test(voice.name) || /\bgoogle\b/i.test(voice.name) || /\b(premium|enhanced|siri)\b/i.test(voice.name)) && !ROBOTIC_VOICE_RE.test(voice.name);
}

export async function checkServerTtsAvailable(): Promise<boolean> {
  const now = Date.now();
  if (serverTtsStatus === 'available') return true;
  if (serverTtsStatus === 'unavailable' && now - serverTtsCheckedAt < SERVER_TTS_RETRY_MS) {
    return false;
  }
  if (serverTtsCheckPromise) return serverTtsCheckPromise;

  serverTtsCheckPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/health`, {
        signal: AbortSignal.timeout(2000),
      });
      if (!res.ok) {
        serverTtsStatus = 'unavailable';
        serverTtsCheckedAt = Date.now();
        return false;
      }
      const data = (await res.json()) as { hasApiKey?: boolean };
      serverTtsStatus = data?.hasApiKey ? 'available' : 'unavailable';
      serverTtsCheckedAt = Date.now();
      return serverTtsStatus === 'available';
    } catch {
      serverTtsStatus = 'unavailable';
      serverTtsCheckedAt = Date.now();
      return false;
    } finally {
      serverTtsCheckPromise = null;
    }
  })();

  return serverTtsCheckPromise;
}

// Warm up server TTS availability check lazily in browser
if (typeof window !== 'undefined') {
  window.setTimeout(() => {
    void checkServerTtsAvailable();
  }, 400);
}

let activeSpeechTimers: number[] = [];

function clearSpeechTimers(): void {
  if (typeof window === 'undefined') return;
  for (const id of activeSpeechTimers) {
    window.clearTimeout(id);
  }
  activeSpeechTimers = [];
}

function scheduleSpeechTimer(fn: () => void, ms: number): void {
  if (typeof window === 'undefined') return;
  const id = window.setTimeout(() => {
    activeSpeechTimers = activeSpeechTimers.filter((t) => t !== id);
    fn();
  }, ms);
  activeSpeechTimers.push(id);
}

interface SpeechChunk {
  text: string;
  pauseAfterMs: number;
  rateOffset: number;
}

/**
 * Découpe un texte en groupes de souffle naturels pour éviter l'effet monotone
 * et introduire des micro-pauses réalistes aux ponctuations.
 */
function splitIntoNaturalBreathChunks(text: string): SpeechChunk[] {
  const cleaned = text.trim();
  if (!cleaned) return [];

  // Sépare aux fins de phrase (incluant ponctuation CJK) tout en gardant la ponctuation attachée
  const rawSentences = cleaned
    .split(/(?<=[.!?…。！？])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: SpeechChunk[] = [];

  for (const sentence of rawSentences) {
    // Découpe les phrases longues aux virgules / deux-points / tirets pour garder un souffle naturel
    const wordCount = sentence.split(/\s+/).length;
    const subParts =
      wordCount > 9 || /[:;—]/.test(sentence)
        ? sentence
            .split(/(?<=[,;:—،؛、])\s+/)
            .map((p) => p.trim())
            .filter(Boolean)
        : [sentence];

    subParts.forEach((part, idx) => {
      const isLastInSentence = idx === subParts.length - 1;
      const endsWithQuestion = /[?？]$/.test(part);
      const endsWithExclamation = /[!！]$/.test(part);
      const endsWithStrongPause = /[;:—；：]$/.test(part);
      const endsWithComma = /[,،、]$/.test(part);

      let pauseAfterMs = 0;
      if (isLastInSentence) {
        pauseAfterMs = endsWithQuestion || endsWithExclamation ? 310 : 260;
      } else if (endsWithStrongPause) {
        pauseAfterMs = 190;
      } else if (endsWithComma) {
        pauseAfterMs = 120;
      }

      // Micro-variation de débit humaine (sans altérer la hauteur de voix)
      const partWords = part.split(/\s+/).length;
      let rateOffset = 0;
      if (endsWithQuestion) rateOffset = -0.03;
      else if (partWords <= 2 && isLastInSentence) rateOffset = -0.025;
      else if (idx === 0 && subParts.length > 1) rateOffset = 0.01;

      chunks.push({ text: part, pauseAfterMs, rateOffset });
    });
  }

  // Pas de pause inutile après le tout dernier segment
  if (chunks.length > 0) {
    chunks[chunks.length - 1].pauseAfterMs = 0;
  }

  return chunks;
}

function stopCurrentPlayback(): void {
  clearSpeechTimers();
  if (activeServerAudio) {
    try {
      activeServerAudio.pause();
      activeServerAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeServerAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  if (isNativePlatform()) {
    try {
      void KigoVoice.stop().catch(() => {});
    } catch {
      // ignore
    }
  }
}

/** Arrête immédiatement toute voix en cours (et annule les lectures en attente). */
export function stopSpeaking(): void {
  speechRequestId++;
  stopCurrentPlayback();
}

/**
 * Ouvre l'écran des voix du téléphone en essayant plusieurs méthodes, l'une après l'autre.
 * Android interdit à une application d'installer elle-même une voix : l'utilisateur
 * télécharge la langue depuis cet écran.
 */
export async function openVoiceInstall(): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    await KigoVoice.openVoiceSettings();
    return true;
  } catch {
    // réglages indisponibles
  }
  return false;
}

async function speakWithServerTts(
  text: string,
  normalizedCode: string,
  bcp47: string,
  speed: 'normal' | 'turtle',
  gender: VoiceGender,
  voiceName: string | undefined,
  requestId: number
): Promise<boolean> {
  try {
    const cacheKey = `${bcp47}|${gender}|${voiceName || ''}|${speed}|${text.slice(0, 600)}`;
    let dataUrl = serverTtsCache.get(cacheKey);
    if (!dataUrl) {
      const res = await fetch(`${API_BASE_URL}/api/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.slice(0, 600),
          languageCode: bcp47 || normalizedCode,
          gender,
          voiceName,
          speed,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (res.status === 503) {
        serverTtsStatus = 'unavailable';
        serverTtsCheckedAt = Date.now();
        return false;
      }
      if (!res.ok) return false;
      const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
      if (!data?.audioBase64) return false;
      const mime = data.mimeType || 'audio/wav';
      dataUrl = `data:${mime};base64,${data.audioBase64}`;
      if (serverTtsCache.size >= MAX_TTS_CACHE_ITEMS) {
        const oldestKey = serverTtsCache.keys().next().value;
        if (oldestKey) serverTtsCache.delete(oldestKey);
      }
      serverTtsCache.set(cacheKey, dataUrl);
      serverTtsStatus = 'available';
    }

    if (requestId !== speechRequestId) return true;
    const audio = new Audio(dataUrl);
    activeServerAudio = audio;
    audio.onended = () => {
      if (activeServerAudio === audio) activeServerAudio = null;
    };
    await audio.play();
    return true;
  } catch {
    return false;
  }
}

function notifyMissingVoice(languageCode: string, errorDetail = ''): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(TTS_MISSING_EVENT, { detail: { languageCode, errorDetail } }));
}

function errorToText(e: unknown): string {
  if (!e) return '';
  const anyE = e as any;
  return String(anyE?.message || anyE?.errorMessage || anyE?.code || e).slice(0, 160);
}

async function speakNative(
  text: string,
  languageCode: string,
  normalizedCode: string,
  bcp47: string,
  speed: 'normal' | 'turtle',
  gender: VoiceGender,
  voiceName: string | undefined,
  requestId: number
): Promise<void> {
  // Prioritize Gemini Studio TTS when configured (much more natural than Android's default engine)
  const canTryServer = serverTtsStatus !== 'unavailable' || Date.now() - serverTtsCheckedAt >= SERVER_TTS_RETRY_MS;
  if (canTryServer) {
    const serverReady = serverTtsStatus === 'available' ? true : await checkServerTtsAvailable();
    if (requestId !== speechRequestId) return;
    if (serverReady) {
      const ok = await speakWithServerTts(text, normalizedCode, bcp47, speed, gender, voiceName, requestId);
      if (ok || requestId !== speechRequestId) return;
    }
  }

  const base = bcp47.split('-')[0].toLowerCase();

  // Langues à essayer : celle demandée, la langue seule, puis toute variante installée (es-US, es-MX…)
  const candidates: string[] = [bcp47, base];
  try {
    const res = await KigoVoice.getLanguages();
    for (const tag of res?.languages || []) {
      const t = String(tag).replace('_', '-');
      if (t.toLowerCase() === base || t.toLowerCase().startsWith(base + '-')) candidates.push(t);
    }
  } catch {
    // ignore
  }
  const unique = Array.from(new Set(candidates));
  let lastError = '';

  for (const lang of unique) {
    if (requestId !== speechRequestId) return;
    try {
      await KigoVoice.speak({
        text,
        lang,
        rate: speed === 'turtle' ? 0.72 : 0.98,
        // Android KigoVoice does not expose voice URI selection, so apply a clear pitch separation for Homme vs Femme
        pitch: gender === 'male' ? 0.8 : 1.06,
      });
      return; // lecture réussie
    } catch (e) {
      lastError = errorToText(e);
      // essayer la variante suivante
    }
  }
  if (requestId === speechRequestId) notifyMissingVoice(languageCode, lastError);
}

function speakWithBrowser(
  text: string,
  normalizedCode: string,
  bcp47: string,
  speed: 'normal' | 'turtle',
  gender: VoiceGender,
  voiceName: string | undefined,
  overrideVoiceURI: string | undefined,
  requestId: number
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    void speakWithServerTts(text, normalizedCode, bcp47, speed, gender, voiceName, requestId);
    return true;
  }

  const playLocalVoice = () => {
    if (requestId !== speechRequestId) return;
    const synth = window.speechSynthesis;
    try {
      synth.cancel();

      const baseRate = speed === 'turtle' ? 0.74 : 0.96;
      const chunks = splitIntoNaturalBreathChunks(text);
      if (!chunks.length) return;

      const speakChunksSequentially = (bestVoice: SpeechSynthesisVoice | null) => {
        const detectedGender = detectVoiceGender(bestVoice);
        const prefs = getVoicePreferences();
        const isManualChoice = Boolean(
          overrideVoiceURI ||
            prefs[`${normalizedCode}:${gender}`] ||
            prefs[`${normalizedCode.split('-')[0]}:${gender}`]
        );
        // Keep pitch pure (1.0) for matched-gender or manually picked voices.
        // If auto-selected voice does not match requested gender, shift pitch clearly so Homme/Femme is unmistakably distinct.
        let targetPitch = 1.0;
        if (!isManualChoice && detectedGender !== gender) {
          targetPitch = gender === 'male' ? 0.74 : 1.1;
        }

        const speakAtIndex = (index: number) => {
          if (requestId !== speechRequestId || index >= chunks.length) return;
          const chunk = chunks[index];
          const utterance = new SpeechSynthesisUtterance(chunk.text);
          utterance.lang = bestVoice?.lang || bcp47 || 'es-ES';
          if (bestVoice) utterance.voice = bestVoice;
          utterance.rate = Math.max(0.62, Math.min(1.15, baseRate + chunk.rateOffset));
          utterance.pitch = targetPitch;
          utterance.volume = 1;

          const proceedNext = () => {
            if (requestId !== speechRequestId) return;
            if (index + 1 < chunks.length) {
              if (chunk.pauseAfterMs > 0) {
                scheduleSpeechTimer(() => speakAtIndex(index + 1), chunk.pauseAfterMs);
              } else {
                speakAtIndex(index + 1);
              }
            }
          };

          utterance.onend = proceedNext;
          utterance.onerror = () => {
            if (requestId !== speechRequestId) return;
            proceedNext();
          };

          try {
            synth.speak(utterance);
            if (synth.paused) synth.resume();
          } catch {
            proceedNext();
          }
        };

        // Petit délai de 40ms après cancel() pour éviter que Chrome/Safari ne coupe la 1re syllabe
        scheduleSpeechTimer(() => speakAtIndex(0), 40);
      };

      const chooseAndSpeak = () => {
        if (requestId !== speechRequestId) return;
        const voices = synth.getVoices();
        const bestVoice = getBestNaturalVoice(normalizedCode, gender, overrideVoiceURI);

        if (!bestVoice && voices.length > 0) {
          // No matching local voice installed — try server TTS as backup
          void speakWithServerTts(text, normalizedCode, bcp47, speed, gender, voiceName, requestId).then((ok) => {
            if (!ok && requestId === speechRequestId) {
              speakChunksSequentially(null);
            }
          });
          return;
        }

        speakChunksSequentially(bestVoice);
      };

      const availableVoices = synth.getVoices();
      if (availableVoices.length) {
        chooseAndSpeak();
      } else {
        let completed = false;
        const finish = () => {
          if (completed || requestId !== speechRequestId) return;
          completed = true;
          synth.removeEventListener?.('voiceschanged', finish);
          chooseAndSpeak();
        };
        synth.addEventListener?.('voiceschanged', finish, { once: true });
        scheduleSpeechTimer(finish, 300);
      }
    } catch {
      void speakWithServerTts(text, normalizedCode, bcp47, speed, gender, voiceName, requestId);
    }
  };

  // Prioritize Gemini Studio TTS whenever available (0ms fallback to local natural voice if unavailable)
  const cacheKey = `${bcp47}|${gender}|${voiceName || ''}|${speed}|${text.slice(0, 600)}`;
  if (serverTtsCache.has(cacheKey) || serverTtsStatus === 'available') {
    void speakWithServerTts(text, normalizedCode, bcp47, speed, gender, voiceName, requestId).then((ok) => {
      if (!ok && requestId === speechRequestId) playLocalVoice();
    });
    return true;
  }

  if (serverTtsStatus === 'unknown' || Date.now() - serverTtsCheckedAt >= SERVER_TTS_RETRY_MS) {
    void checkServerTtsAvailable().then((available) => {
      if (requestId !== speechRequestId) return;
      if (available) {
        void speakWithServerTts(text, normalizedCode, bcp47, speed, gender, voiceName, requestId).then((ok) => {
          if (!ok && requestId === speechRequestId) playLocalVoice();
        });
      } else {
        playLocalVoice();
      }
    });
    return true;
  }

  playLocalVoice();
  return true;
}

export function speakText(
  text: string,
  langCode: string = 'es',
  speed: 'normal' | 'turtle' = 'normal',
  overrideSettings?: Partial<InAppVoiceSettings>
): boolean {
  if (typeof window === 'undefined' || !text?.trim()) return false;

  unlockMobileAudio();

  const cleanText = sanitizeTextForSpeech(text);
  if (!cleanText) return false;

  const { normalizedCode, bcp47 } = getBcp47ForLang(langCode);
  const requestId = ++speechRequestId;
  const savedSettings = getInAppVoiceSettings();
  const gender: VoiceGender = overrideSettings?.gender || savedSettings.gender;
  const voiceName: string | undefined = overrideSettings?.voiceId || savedSettings.voiceId;
  const overrideVoiceURI: string | undefined = overrideSettings?.overrideVoiceURI;

  stopCurrentPlayback();

  if (isNativePlatform()) {
    void speakNative(cleanText, normalizedCode, normalizedCode, bcp47, speed, gender, voiceName, requestId);
    return true;
  }
  return speakWithBrowser(cleanText, normalizedCode, bcp47, speed, gender, voiceName, overrideVoiceURI, requestId);
}
