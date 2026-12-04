/**
 * Effets sonores (Web Audio API) + synthèse vocale 100 % locale, sans serveur :
 * - APK Android : moteur vocal natif du téléphone (plugin Capacitor Text-to-Speech)
 * - Navigateur web : Web Speech API
 * Si la voix d'une langue n'est pas installée sur le téléphone, un évènement
 * `kigo-tts-missing` est émis (affiché par <TtsMissingBanner/>) avec un bouton d'installation.
 */

import { Capacitor, registerPlugin } from '@capacitor/core';

// Pont vers le plugin natif @capacitor-community/text-to-speech (installé côté Android par le workflow).
// On l'enregistre par son nom pour que le build web ne dépende pas du paquet npm.
interface TextToSpeechPlugin {
  speak(options: {
    text: string;
    lang?: string;
    rate?: number;
    pitch?: number;
    volume?: number;
    category?: string;
    queueStrategy?: number;
  }): Promise<void>;
  stop(): Promise<void>;
  isLanguageSupported(options: { lang: string }): Promise<{ supported: boolean }>;
  openInstall(): Promise<void>;
  getSupportedLanguages(): Promise<{ languages: string[] }>;
}
const TextToSpeech = registerPlugin<TextToSpeechPlugin>('TextToSpeech');

// Petit plugin natif Kigo (ajouté par le workflow Android) : ouvre les réglages de voix du téléphone.
interface KigoVoicePlugin {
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
}

const VOICE_SETTINGS_KEY = 'kigo_inapp_voice_settings_v2';
const VOICE_PREFS_KEY = 'kigo_speech_voice_preferences_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;

  getContext(): AudioContext | null {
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

export function setVoicePreference(languageId: string, voiceURI: string): void {
  try {
    const prefs = getVoicePreferences();
    prefs[languageId] = voiceURI;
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

function stopCurrentPlayback(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  if (isNativePlatform()) {
    try {
      void TextToSpeech.stop().catch(() => {});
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
    // essayer la méthode suivante
  }
  try {
    await TextToSpeech.openInstall();
    return true;
  } catch {
    return false;
  }
}

/** Ouvre la page Play Store de « Synthèse vocale Google » (moteur vocal avec toutes les langues). */
export function openGoogleTtsStore(): void {
  try {
    window.open('https://play.google.com/store/apps/details?id=com.google.android.tts', '_blank');
  } catch {
    // ignore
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
  bcp47: string,
  speed: 'normal' | 'turtle',
  gender: VoiceGender,
  requestId: number
): Promise<void> {
  const base = bcp47.split('-')[0].toLowerCase();

  // Langues à essayer : celle demandée, la langue seule, puis toute variante installée (es-US, es-MX…)
  const candidates: string[] = [bcp47, base];
  try {
    const res = await TextToSpeech.getSupportedLanguages();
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
      await TextToSpeech.speak({
        text,
        lang,
        rate: speed === 'turtle' ? 0.6 : 0.95,
        pitch: gender === 'male' ? 0.85 : 1.05,
        volume: 1.0,
        category: 'playback',
        queueStrategy: 0,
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
  requestId: number
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const synth = window.speechSynthesis;
  try {
    synth.cancel();
    synth.resume();

    const utterance = new SpeechSynthesisUtterance(text.trim());
    utterance.lang = bcp47 || 'es-ES';
    utterance.rate = speed === 'turtle' ? 0.65 : 0.95;
    utterance.pitch = gender === 'male' ? 0.85 : 1.05;
    utterance.volume = 1;

    const chooseVoice = () => {
      if (requestId !== speechRequestId) return;
      const voices = synth.getVoices();
      const normalizedTarget = utterance.lang.toLowerCase();
      const preferences = getVoicePreferences();
      const preferredURI = preferences[normalizedCode];
      const preferredVoice = preferredURI ? voices.find((v) => v.voiceURI === preferredURI) : undefined;

      const langVoices = voices.filter(
        (v) =>
          v.lang.toLowerCase().replace('_', '-') === normalizedTarget ||
          v.lang.toLowerCase().replace('_', '-').startsWith(normalizedCode) ||
          v.lang.toLowerCase().replace('_', '-').startsWith(normalizedTarget.split('-')[0])
      );

      const genderHintRe =
        gender === 'male'
          ? /\b(male|homme|man|david|mark|daniel|thomas|pablo|carlos|diego|jorge|luca|matteo|stefan|hans|paul|henri|kenji|hiro|jun)\b/i
          : /\b(female|femme|woman|zira|samantha|victoria|susan|monica|paulina|elena|lucia|laura|alice|federica|anna|katrin|marie|julie|kyoko|haruka)\b/i;

      const matchingVoice =
        preferredVoice ||
        langVoices.find((v) => genderHintRe.test(v.name)) ||
        langVoices[0];

      if (matchingVoice) utterance.voice = matchingVoice;
      try {
        synth.speak(utterance);
        synth.resume();
      } catch {
        // ignore
      }
    };

    const availableVoices = synth.getVoices();
    if (availableVoices.length) {
      chooseVoice();
    } else {
      let completed = false;
      const finish = () => {
        if (completed || requestId !== speechRequestId) return;
        completed = true;
        synth.removeEventListener?.('voiceschanged', finish);
        chooseVoice();
      };
      synth.addEventListener?.('voiceschanged', finish, { once: true });
      window.setTimeout(finish, 300);
    }
    return true;
  } catch {
    return false;
  }
}

export function speakText(
  text: string,
  langCode: string = 'es',
  speed: 'normal' | 'turtle' = 'normal',
  overrideSettings?: Partial<InAppVoiceSettings>
): boolean {
  if (typeof window === 'undefined' || !text?.trim()) return false;

  unlockMobileAudio();

  const langMap: Record<string, string> = {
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
  const cleanText = text.trim();
  const normalizedCode = String(langCode).trim().toLowerCase().replace('_', '-');
  const bcp47 = langMap[normalizedCode] || normalizedCode;
  const requestId = ++speechRequestId;
  const gender: VoiceGender = overrideSettings?.gender || getInAppVoiceSettings().gender;

  stopCurrentPlayback();

  if (isNativePlatform()) {
    void speakNative(cleanText, normalizedCode, bcp47, speed, gender, requestId);
    return true;
  }
  return speakWithBrowser(cleanText, normalizedCode, bcp47, speed, gender, requestId);
}
