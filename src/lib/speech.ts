import type { SpeechLanguage } from '../types';

/**
 * Plays a gentle two-note confirmation tone via Web Audio API.
 * Used as fallback when speechSynthesis is unavailable or has no suitable voices.
 */
export function playGentleTone(kind: 'prompt' | 'saved' | 'error' = 'prompt'): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    osc.type = 'sine';

    if (kind === 'saved') {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
    } else if (kind === 'error') {
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.setValueAtTime(262, now + 0.12);
    } else {
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554.37, now + 0.1);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.start(now);
    osc.stop(now + 0.25);
    osc.onended = () => {
      ctx.close().catch(() => undefined);
    };
  } catch {
    // Ignore audio context restrictions
  }
}

function selectBestVoice(
  voices: SpeechSynthesisVoice[],
  langPref: SpeechLanguage
): {
  voice?: SpeechSynthesisVoice;
  lang: string;
} | null {
  if (!voices || voices.length === 0) return null;

  if (langPref === 'ta') {
    const taIn = voices.find((v) => v.lang.toLowerCase() === 'ta-in');
    if (taIn) return { voice: taIn, lang: 'ta-IN' };
    const taAny = voices.find((v) => v.lang.toLowerCase().startsWith('ta'));
    if (taAny) return { voice: taAny, lang: taAny.lang };
  }

  if (langPref === 'hi') {
    const hiIn = voices.find((v) => v.lang.toLowerCase() === 'hi-in');
    if (hiIn) return { voice: hiIn, lang: 'hi-IN' };
    const hiAny = voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
    if (hiAny) return { voice: hiAny, lang: hiAny.lang };
  }

  const enIn = voices.find((v) => v.lang.toLowerCase() === 'en-in');
  if (enIn) return { voice: enIn, lang: 'en-IN' };

  const enAny = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  if (enAny) return { voice: enAny, lang: enAny.lang };

  return null;
}

/**
 * Speaks a confirmation or clarifying prompt aloud using speechSynthesis
 * in the chosen Agent Response language (en-IN default, ta-IN, or hi-IN), falling back to tone.
 */
export function speakAloud(
  text: string,
  langPref: SpeechLanguage | boolean = 'en'
): Promise<void> {
  const normalizedPref: SpeechLanguage =
    typeof langPref === 'boolean' ? (langPref ? 'ta' : 'en') : langPref;

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    playGentleTone('prompt');
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    try {
      window.speechSynthesis.cancel();
      const voices = window.speechSynthesis.getVoices();
      const chosen = selectBestVoice(voices, normalizedPref);

      const utter = new SpeechSynthesisUtterance(text);
      if (chosen?.voice) {
        utter.voice = chosen.voice;
        utter.lang = chosen.lang;
      } else {
        utter.lang =
          normalizedPref === 'ta'
            ? 'ta-IN'
            : normalizedPref === 'hi'
              ? 'hi-IN'
              : 'en-IN';
      }
      utter.rate = 0.95;

      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        resolve();
      };

      const estMs = Math.min(7000, Math.max(1800, text.split(/\s+/).length * 480));
      const timer = window.setTimeout(finish, estMs);

      utter.onend = () => {
        window.clearTimeout(timer);
        finish();
      };
      utter.onerror = () => {
        window.clearTimeout(timer);
        playGentleTone('prompt');
        finish();
      };

      playGentleTone('prompt');
      window.speechSynthesis.speak(utter);
    } catch {
      playGentleTone('prompt');
      resolve();
    }
  });
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}
