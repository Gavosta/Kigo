/**
 * Audio synthesis helper using Web Audio API for UI sound effects,
 * plus built-in in-app Kigo TTS (Male / Female voices via server Gemini TTS)
 * with resilient Web Speech API fallback so mobile Android WebView always speaks
 * without needing phone system TTS settings.
 */

import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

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

// Persistent shared <audio> element unlocked on mobile WebView gestures
let sharedAudioElement: HTMLAudioElement | null = null;
let audioUnlocked = false;
let speechRequestId = 0;

// In-memory LRU audio cache (key: voiceId|lang|text -> objectUrl)
const ttsAudioCache = new Map<string, string>();
const MAX_TTS_CACHE = 60;

function getSharedAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!sharedAudioElement) {
    sharedAudioElement = new Audio();
    sharedAudioElement.setAttribute('playsinline', 'true');
  }
  return sharedAudioElement;
}

export function unlockMobileAudio(): void {
  if (typeof window === 'undefined') return;
  sounds.unlock();
  if (audioUnlocked) return;
  audioUnlocked = true;
  const audio = getSharedAudio();
  if (audio) {
    try {
      // Silent tiny WAV to unlock HTMLAudioElement inside Android WebView
      audio.src =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      audio.volume = 0.01;
      void audio.play().then(() => {
        audio.pause();
        audio.volume = 1;
      }).catch(() => {
        audio.volume = 1;
      });
    } catch {
      // ignore
    }
  }
}

if (typeof window !== 'undefined') {
  const onceUnlock = () => unlockMobileAudio();
  window.addEventListener('pointerdown', onceUnlock, { passive: true });
  window.addEventListener('touchstart', onceUnlock, { passive: true });
}

function pcmToWav(pcm: Uint8Array, sampleRate: number, channels = 1, bitsPerSample = 16): Uint8Array {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const buffer = new ArrayBuffer(44 + pcm.length);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcm.length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, pcm.length, true);
  new Uint8Array(buffer, 44).set(pcm);
  return new Uint8Array(buffer);
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  let bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  let type = mimeType || 'audio/wav';
  // Gemini TTS renvoie du PCM brut (ex: "audio/L16;codec=pcm;rate=24000") :
  // Android WebView ne sait pas le lire dans <audio>, on l'enveloppe en WAV.
  if (/L16|pcm/i.test(type) || !/wav|mpeg|mp3|ogg|webm|aac|mp4/i.test(type)) {
    const rateMatch = /rate=(\d+)/i.exec(type);
    bytes = pcmToWav(bytes, rateMatch ? parseInt(rateMatch[1], 10) : 24000);
    type = 'audio/wav';
  }
  const blob = new Blob([bytes], { type });
  return URL.createObjectURL(blob);
}

function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function stopCurrentPlayback(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  if (sharedAudioElement) {
    try {
      sharedAudioElement.pause();
      sharedAudioElement.currentTime = 0;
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

/** Arrête immédiatement toute lecture audio/voix en cours (et annule les lectures en attente). */
export function stopSpeaking(): void {
  speechRequestId++;
  stopCurrentPlayback();
}

async function speakWithNativeTts(
  text: string,
  bcp47: string,
  speed: 'normal' | 'turtle',
  requestId: number
): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    if (requestId !== speechRequestId) return true;
    await TextToSpeech.speak({
      text,
      lang: bcp47,
      rate: speed === 'turtle' ? 0.65 : 0.95,
      pitch: 1.0,
      volume: 1.0,
      category: 'playback',
      queueStrategy: 0,
    });
    return true;
  } catch {
    return false;
  }
}

function speakWithBrowserFallbackInner(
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
  if (typeof window === 'undefined' || !text?.trim()) {
    return false;
  }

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

  const saved = getInAppVoiceSettings();
  const gender: VoiceGender = overrideSettings?.gender || saved.gender;
  const voiceId: string =
    overrideSettings?.voiceId ||
    (overrideSettings?.gender
      ? overrideSettings.gender === 'male'
        ? 'Charon'
        : 'Kore'
      : saved.voiceId);

  stopCurrentPlayback();

  const cacheKey = `${voiceId}|${normalizedCode}|${cleanText}`;
  const audioEl = getSharedAudio();

  const playUrl = async (objectUrl: string): Promise<boolean> => {
    if (requestId !== speechRequestId || !audioEl) return false;
    try {
      audioEl.src = objectUrl;
      audioEl.playbackRate = speed === 'turtle' ? 0.72 : 1.0;
      audioEl.volume = 1;
      await audioEl.play();
      return true;
    } catch {
      return false;
    }
  };

  // Serve directly from in-app audio cache if already synthesized
  const cachedUrl = ttsAudioCache.get(cacheKey);
  if (cachedUrl && audioEl) {
    void playUrl(cachedUrl).then((ok) => {
      if (!ok && requestId === speechRequestId) {
        speakWithBrowserFallback(cleanText, normalizedCode, bcp47, speed, gender, requestId);
      }
    });
    return true;
  }

  // Synthesize speech via Kigo built-in backend TTS (works on Android WebView without phone settings)
  void (async () => {
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 15000);
      const response = await fetch(`${API_BASE_URL}/api/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          languageCode: normalizedCode,
          gender,
          voiceName: voiceId,
          speed,
        }),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      if (requestId !== speechRequestId) return;
      if (!response.ok) throw new Error('TTS HTTP ' + response.status);

      const data = (await response.json()) as { audioBase64?: string; mimeType?: string };
      if (!data.audioBase64) throw new Error('Audio vide');

      const blobUrl = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      if (ttsAudioCache.size >= MAX_TTS_CACHE) {
        const oldestKey = ttsAudioCache.keys().next().value;
        if (oldestKey) {
          const oldUrl = ttsAudioCache.get(oldestKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          ttsAudioCache.delete(oldestKey);
        }
      }
      ttsAudioCache.set(cacheKey, blobUrl);

      if (requestId !== speechRequestId) return;
      const played = await playUrl(blobUrl);
      if (!played && requestId === speechRequestId) {
        speakWithBrowserFallback(cleanText, normalizedCode, bcp47, speed, gender, requestId);
      }
    } catch {
      if (requestId === speechRequestId) {
        speakWithBrowserFallback(cleanText, normalizedCode, bcp47, speed, gender, requestId);
      }
    }
  })();

  return true;
}

function speakWithBrowserFallback(
  text: string,
  normalizedCode: string,
  bcp47: string,
  speed: 'normal' | 'turtle',
  gender: VoiceGender,
  requestId: number
): void {
  if (requestId !== speechRequestId) return;
  void speakWithNativeTts(text, bcp47, speed, requestId).then((ok) => {
    if (ok || requestId !== speechRequestId) return;
    speakWithBrowserFallbackInner(text, normalizedCode, bcp47, speed, gender, requestId);
  });
}
