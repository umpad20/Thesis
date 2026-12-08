"use client";

export type VoiceAccent = "filipino" | "american";
export type VoiceEngine = "natural" | "browser";

export interface VoicePreferences {
  gender: "female" | "male";
  accent: VoiceAccent;
  engine: VoiceEngine;
  rate: number;
  pitch: number;
  selectedVoiceName?: string;
}

export const DEFAULT_PREFERENCES: VoicePreferences = {
  gender: "female",
  accent: "filipino",
  engine: "natural",
  rate: 0.9,
  pitch: 1.0,
};

const STORAGE_KEY = "readsmart_voice_preferences";

// Client-side playback & cache state for natural neural audio
const clientAudioUrlCache = new Map<string, string>();
const MAX_CLIENT_CACHE = 80;
let activeAudioEl: HTMLAudioElement | null = null;
let activeFetchController: AbortController | null = null;
let activePlaybackToken = 0;

// Warm-load browser speechSynthesis voices early on supported browsers
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };
  } catch {
    // ignore
  }
}

export function getVoicePreferences(): VoicePreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      accent: parsed.accent === "american" ? "american" : "filipino",
      engine: parsed.engine === "browser" ? "browser" : "natural",
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function saveVoicePreferences(prefs: Partial<VoicePreferences>): VoicePreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const current = getVoicePreferences();
    const updated: VoicePreferences = { ...current, ...prefs };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("readsmart_voice_changed"));
    return updated;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function getActiveVoiceLabel(prefs: VoicePreferences): string {
  if (prefs.engine === "browser") {
    return prefs.accent === "filipino"
      ? `Classic Browser · PH (${prefs.gender === "female" ? "Female" : "Male"})`
      : `Classic Browser · US (${prefs.gender === "female" ? "Female" : "Male"})`;
  }
  if (prefs.accent === "filipino") {
    return prefs.gender === "female"
      ? "Filipino Natural · Rosa"
      : "Filipino Natural · James";
  }
  return prefs.gender === "female"
    ? "American Natural · Jenny"
    : "American Natural · Guy";
}

/**
 * Stops ALL active narration cleanly — both Natural Neural HTML5 audio and Web Speech API.
 */
export function stopVoiceNarration(): void {
  activePlaybackToken++;

  if (activeFetchController) {
    try {
      activeFetchController.abort();
    } catch {
      // ignore
    }
    activeFetchController = null;
  }

  if (activeAudioEl) {
    try {
      activeAudioEl.onended = null;
      activeAudioEl.onerror = null;
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

/**
 * Find best matching browser voice for selected gender & accent,
 * strictly ranking Natural / Online / Neural / Google voices above legacy robotic voices.
 */
export function getMatchingVoice(
  gender: "female" | "male",
  accent?: VoiceAccent
): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;

  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  const resolvedAccent = accent || getVoicePreferences().accent || "filipino";

  const phVoices = voices.filter((v) => {
    const lang = v.lang.replace(/_/g, "-").toLowerCase();
    return lang.startsWith("en-ph") || lang.startsWith("fil") || lang.startsWith("tl");
  });
  const usVoices = voices.filter((v) =>
    v.lang.replace(/_/g, "-").toLowerCase().startsWith("en-us")
  );
  const generalEnVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));

  const pool =
    resolvedAccent === "filipino"
      ? phVoices.length > 0
        ? phVoices
        : usVoices.length > 0
        ? usVoices
        : generalEnVoices.length > 0
        ? generalEnVoices
        : voices
      : usVoices.length > 0
      ? usVoices
      : generalEnVoices.length > 0
      ? generalEnVoices
      : voices;

  const femaleKeywords = [
    "rosa",
    "jenny",
    "aria",
    "ana",
    "samantha",
    "google us english",
    "natural",
    "online",
    "neural",
    "female",
    "eva",
    "karen",
    "zira",
  ];
  const maleKeywords = [
    "james",
    "guy",
    "christopher",
    "andrew",
    "alex",
    "daniel",
    "natural",
    "online",
    "neural",
    "male",
    "mark",
    "david",
  ];

  const targetKeywords = gender === "female" ? femaleKeywords : maleKeywords;

  // 1. Prefer Online/Natural/Neural voices matching the desired gender first
  const naturalPool = pool.filter((v) => {
    const n = v.name.toLowerCase();
    return n.includes("natural") || n.includes("neural") || n.includes("online") || n.includes("google");
  });

  if (naturalPool.length > 0) {
    for (const keyword of targetKeywords) {
      const match = naturalPool.find((v) => v.name.toLowerCase().includes(keyword));
      if (match) return match;
    }
    return naturalPool[0];
  }

  // 2. Fallback to standard voice matching priority keywords
  for (const keyword of targetKeywords) {
    const match = pool.find((v) => v.name.toLowerCase().includes(keyword));
    if (match) return match;
  }

  return pool[0] || null;
}

function speakWithBrowserFallback(
  text: string,
  prefs: VoicePreferences,
  token: number,
  onEnd?: () => void,
  onError?: () => void
): SpeechSynthesisUtterance | null {
  if (token !== activePlaybackToken) return null;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return null;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = prefs.rate || 0.9;
  utterance.pitch = prefs.pitch || (prefs.gender === "female" ? 1.02 : 0.95);

  const matchingVoice = getMatchingVoice(prefs.gender, prefs.accent);
  if (matchingVoice) {
    utterance.voice = matchingVoice;
    utterance.lang = matchingVoice.lang || (prefs.accent === "filipino" ? "en-PH" : "en-US");
  } else {
    utterance.lang = prefs.accent === "filipino" ? "en-PH" : "en-US";
  }

  utterance.onend = () => {
    if (token === activePlaybackToken) onEnd?.();
  };
  utterance.onerror = () => {
    if (token === activePlaybackToken) onError?.();
  };

  window.speechSynthesis.speak(utterance);
  return utterance;
}

function makeCacheKey(text: string, prefs: VoicePreferences): string {
  return `${prefs.accent}|${prefs.gender}|${prefs.rate}|${prefs.pitch}|${text.trim()}`;
}

async function fetchNaturalAudioUrl(
  text: string,
  prefs: VoicePreferences,
  signal?: AbortSignal
): Promise<string> {
  const key = makeCacheKey(text, prefs);
  const cached = clientAudioUrlCache.get(key);
  if (cached) return cached;

  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: text.trim(),
      accent: prefs.accent,
      gender: prefs.gender,
      rate: prefs.rate,
      pitch: prefs.pitch,
    }),
    signal,
  });

  if (!res.ok) {
    throw new Error(`TTS HTTP ${res.status}`);
  }

  const blob = await res.blob();
  if (!blob || blob.size === 0) {
    throw new Error("Empty audio blob");
  }

  const objectUrl = URL.createObjectURL(blob);
  if (clientAudioUrlCache.size >= MAX_CLIENT_CACHE) {
    const oldestKey = clientAudioUrlCache.keys().next().value;
    if (oldestKey) {
      const oldUrl = clientAudioUrlCache.get(oldestKey);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      clientAudioUrlCache.delete(oldestKey);
    }
  }
  clientAudioUrlCache.set(key, objectUrl);
  return objectUrl;
}

/**
 * Silently pre-fetches the next story sentence into memory cache for 0ms seamless transitions.
 */
export function prefetchSentenceAudio(text: string): void {
  if (typeof window === "undefined" || !text?.trim()) return;
  const prefs = getVoicePreferences();
  if (prefs.engine !== "natural") return;
  const key = makeCacheKey(text, prefs);
  if (clientAudioUrlCache.has(key)) return;
  void fetchNaturalAudioUrl(text, prefs).catch(() => {
    // non-blocking prefetch
  });
}

/**
 * Speak text with current user voice preferences.
 * - In "natural" mode: streams authentic Filipino Natural (en-PH) or American Natural (en-US)
 *   neural audio via /api/tts with automatic fallback to browser Web Speech API if offline/slow.
 * - In "browser" mode: speaks immediately via upgraded browser Web Speech API.
 */
export function speakSentenceWithVoice(
  text: string,
  onEnd?: () => void,
  onError?: () => void
): SpeechSynthesisUtterance | null {
  if (typeof window === "undefined") {
    onEnd?.();
    return null;
  }

  const cleanText = text.trim();
  if (!cleanText) {
    onEnd?.();
    return null;
  }

  stopVoiceNarration();
  const token = activePlaybackToken;
  const prefs = getVoicePreferences();

  // Direct offline browser mode
  if (prefs.engine === "browser") {
    return speakWithBrowserFallback(cleanText, prefs, token, onEnd, onError);
  }

  // Natural neural AI voice mode with automatic fallback to browser speechSynthesis
  const controller = new AbortController();
  activeFetchController = controller;
  const timeoutId = window.setTimeout(() => controller.abort(), 5000);

  fetchNaturalAudioUrl(cleanText, prefs, controller.signal)
    .then((audioUrl) => {
      window.clearTimeout(timeoutId);
      if (token !== activePlaybackToken) return;

      const audio = new Audio(audioUrl);
      activeAudioEl = audio;

      audio.onended = () => {
        if (token === activePlaybackToken) {
          activeAudioEl = null;
          onEnd?.();
        }
      };

      audio.onerror = () => {
        if (token !== activePlaybackToken) return;
        activeAudioEl = null;
        speakWithBrowserFallback(cleanText, prefs, token, onEnd, onError);
      };

      audio.play().catch(() => {
        if (token !== activePlaybackToken) return;
        activeAudioEl = null;
        speakWithBrowserFallback(cleanText, prefs, token, onEnd, onError);
      });
    })
    .catch(() => {
      window.clearTimeout(timeoutId);
      if (token !== activePlaybackToken) return;
      // Seamless automatic fallback to upgraded browser voice if offline/timeout
      speakWithBrowserFallback(cleanText, prefs, token, onEnd, onError);
    });

  return null;
}
