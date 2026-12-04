/**
 * Audio synthesis helper using Web Audio API for zero-dependency sound effects.
 * Speech synthesis helper using standard Web Speech API for authentic pronunciation.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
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

  // Play ascending upbeat chime for correct answer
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

    playTone(523.25, now, 0.12); // C5
    playTone(659.25, now + 0.08, 0.14); // E5
    playTone(783.99, now + 0.16, 0.22); // G5
  }

  // Play gentle buzz for error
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

  // Play cheerful fanfare for level up / victory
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

  // Play soft gem/star collect sound
  playGems() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, now); // B5
    osc.frequency.exponentialRampToValueAtTime(1318.51, now + 0.15); // E6

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  // Play subtle tap sound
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

// Text-to-speech helper with resilient voice selection for desktop browsers and Android WebView.
// Some browsers populate getVoices() asynchronously, so speech must still work with
// the system default voice when the voice list is initially empty.
let speechRequestId = 0;
const VOICE_PREFS_KEY = 'kigo_speech_voice_preferences_v1';

export function getVoicePreferences(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(VOICE_PREFS_KEY) || '{}'); }
  catch { return {}; }
}

export function setVoicePreference(languageId: string, voiceURI: string): void {
  try {
    const prefs = getVoicePreferences();
    prefs[languageId] = voiceURI;
    localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify(prefs));
  } catch { /* Storage may be unavailable in private browsing. */ }
}

export function getAvailableSpeechVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices();
}


export function speakText(
  text: string,
  langCode: string = 'es',
  speed: 'normal' | 'turtle' = 'normal'
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text?.trim()) {
    return false;
  }

  const langMap: Record<string, string> = {
    es: 'es-ES', en: 'en-US', ja: 'ja-JP', it: 'it-IT', de: 'de-DE',
    fr: 'fr-FR', pt: 'pt-BR', zh: 'zh-CN', ar: 'ar-SA', ru: 'ru-RU',
    ko: 'ko-KR', nl: 'nl-NL',
  };
  const normalizedCode = String(langCode).trim().toLowerCase().replace('_', '-');
  const bcp47 = langMap[normalizedCode] || normalizedCode;
  const requestId = ++speechRequestId;
  const synth = window.speechSynthesis;

  try {
    // Clear a stuck/pending utterance before starting a new one (common in Chromium WebView).
    synth.cancel();
    synth.resume();

    const utterance = new SpeechSynthesisUtterance(text.trim());
    utterance.lang = bcp47 || 'es-ES';
    utterance.rate = speed === 'turtle' ? 0.65 : 0.95;
    utterance.pitch = speed === 'turtle' ? 0.98 : 1;
    utterance.volume = 1;

    const chooseVoice = () => {
      if (requestId !== speechRequestId) return;
      const voices = synth.getVoices();
      const normalizedTarget = utterance.lang.toLowerCase();
      const preferences = getVoicePreferences();
      const preferredURI = preferences[normalizedCode];
      const preferredVoice = preferredURI ? voices.find(v => v.voiceURI === preferredURI) : undefined;
      const matchingVoice = preferredVoice
        || voices.find(v => v.lang.toLowerCase().replace('_', '-') === normalizedTarget)
        || voices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(normalizedCode))
        || voices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(normalizedTarget.split('-')[0]));
      if (matchingVoice) utterance.voice = matchingVoice;
      try {
        synth.speak(utterance);
        // Chromium can leave synthesis paused after cancel() or after backgrounding the app.
        synth.resume();
      } catch (error) {
        console.warn('[Kigo] Impossible de démarrer la prononciation :', error);
      }
    };

    // Use the current voice list immediately when available. Otherwise wait briefly for
    // voiceschanged, while retaining a timeout fallback to the device's default voice.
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
      window.setTimeout(finish, 350);
    }
    return true;
  } catch (error) {
    console.warn('[Kigo] Erreur de synthèse vocale :', error);
    return false;
  }
}
