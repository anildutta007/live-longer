export interface SpeakOptions {
  voiceURI?: string;
  rate?: number;
  playChime?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getAvailableEnglishVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  const all = window.speechSynthesis.getVoices();
  const english = all.filter((v) => v.lang.toLowerCase().startsWith('en'));
  return english.length > 0 ? english : all;
}

export function pickBestCoachVoice(preferredURI?: string): SpeechSynthesisVoice | null {
  const voices = getAvailableEnglishVoices();
  if (voices.length === 0) return null;

  if (preferredURI) {
    const found = voices.find((v) => v.voiceURI === preferredURI);
    if (found) return found;
  }

  // Prefer natural neural voices on Edge/Windows/Chrome/macOS
  const priorityMatchers = [
    /Natural/i,
    /Aria/i,
    /Jenny/i,
    /Guy/i,
    /Sonia/i,
    /Ryan/i,
    /Google UK English/i,
    /Google US English/i,
    /Samantha/i,
    /Daniel/i,
  ];

  for (const regex of priorityMatchers) {
    const match = voices.find((v) => regex.test(v.name));
    if (match) return match;
  }

  return voices[0];
}

export function playSoftCoachChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + startOffset + 0.03);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        ctx.currentTime + startOffset + duration
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + duration);
    };

    // Gentle ascending 2-note chime (C5 -> E5)
    playTone(523.25, 0, 0.22);
    playTone(659.25, 0.16, 0.32);
  } catch {
    // Ignore audio context errors when autoplay restricted
  }
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakCoachMessage(text: string, options: SpeakOptions = {}): void {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    options.onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();

  if (options.playChime) {
    playSoftCoachChime();
  }

  // Strip markdown asterisks/bullets so TTS reads naturally
  const cleanSpeechText = text
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/^[-•]\s+/gm, '')
    .replace(/#/g, '')
    .trim();

  const utterance = new SpeechSynthesisUtterance(cleanSpeechText);
  const chosenVoice = pickBestCoachVoice(options.voiceURI);
  if (chosenVoice) {
    utterance.voice = chosenVoice;
  }
  utterance.rate = options.rate ?? 1.0;
  utterance.pitch = 1.0;

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => {
    options.onError?.();
    options.onEnd?.();
  };

  setTimeout(
    () => {
      window.speechSynthesis.speak(utterance);
    },
    options.playChime ? 280 : 30
  );
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startVoiceRecognition(callbacks: {
  onTranscript: (finalText: string) => void;
  onInterim?: (interimText: string) => void;
  onEnd?: () => void;
  onError?: (errMessage: string) => void;
}): (() => void) | null {
  if (!isSpeechRecognitionSupported()) {
    callbacks.onError?.('Voice recognition is not supported in this browser (try Chrome or Edge).');
    return null;
  }

  stopSpeaking();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
  const recognition = new RecognitionCtor();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  let finalTranscript = '';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  recognition.onresult = (event: any) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += text;
      } else {
        interim += text;
      }
    }
    if (interim) callbacks.onInterim?.(interim);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  recognition.onerror = (event: any) => {
    callbacks.onError?.(
      event?.error === 'not-allowed'
        ? 'Microphone access was blocked. Please allow microphone permission in your browser.'
        : `Microphone error: ${event?.error || 'unknown'}`
    );
  };

  recognition.onend = () => {
    if (finalTranscript.trim()) {
      callbacks.onTranscript(finalTranscript.trim());
    }
    callbacks.onEnd?.();
  };

  recognition.start();

  return () => {
    try {
      recognition.stop();
    } catch {
      // ignore
    }
  };
}

export async function triggerBrowserNotification(title: string, body: string): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    new Notification(title, { body });
  }
}
