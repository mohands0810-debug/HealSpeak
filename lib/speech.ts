"use client";

export interface SpeechRecognitionResultItem {
  transcript: string;
  confidence?: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionResultItem;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult:
    | ((event: {
        resultIndex?: number;
        results: ArrayLike<SpeechRecognitionResultLike>;
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export async function ensureMicPermission(): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (
    typeof navigator === "undefined" ||
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
  ) {
    return { ok: true };
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    for (const track of stream.getTracks()) {
      track.stop();
    }
    return { ok: true };
  } catch (err) {
    const name = err instanceof Error ? err.name : "NotAllowedError";
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      return {
        ok: false,
        error:
          "Microphone permission denied. Click the lock/mic icon in the browser address bar to allow microphone access.",
      };
    }
    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return {
        ok: false,
        error: "No microphone device found. Please check your mic or type instead.",
      };
    }
    return { ok: true };
  }
}

export function createSpeechRecognition(
  lang: "en-IN" | "kn-IN" | "ml-IN"
): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, new () => SpeechRecognitionLike>;
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = lang;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  return recognition;
}

export function formatSpeechError(errorCode: string): string {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission denied. Allow mic access in browser settings or type instead.";
    case "no-speech":
      return "No speech detected. Check your Windows/browser default microphone or type instead.";
    case "audio-capture":
      return "No microphone found on this device. Please type instead.";
    case "network":
      return "Browser speech recognition service is unreachable (common in some Chromium browsers without Google Speech API). Please type instead.";
    case "aborted":
      return "Voice capture stopped.";
    default:
      return `Voice input unavailable (${errorCode}). Please type instead.`;
  }
}

export function speakMalayalam(text: string): {
  supported: boolean;
  hasMalayalamVoice: boolean;
} {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { supported: false, hasMalayalamVoice: false };
  }
  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  const mlVoice = voices.find((v) =>
    v.lang.toLowerCase().startsWith("ml")
  );

  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ml-IN";
  if (mlVoice) {
    utterance.voice = mlVoice;
  }
  utterance.rate = 0.9;
  synth.speak(utterance);

  return { supported: true, hasMalayalamVoice: Boolean(mlVoice) };
}
