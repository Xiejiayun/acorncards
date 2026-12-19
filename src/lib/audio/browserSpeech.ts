"use client";

export type SpeechMode = "slow" | "normal" | "example";

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

export function stopSpeech(): void {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

function pickBestVoice(accent: "US" | "UK"): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const targetLang = accent === "UK" ? "en-GB" : "en-US";
  const preferredNames =
    accent === "UK"
      ? ["Libby", "Sonia", "Maisie", "Martha", "Google UK English Female", "Daniel"]
      : ["Aria", "Ana", "Jenny", "Samantha", "Google US English", "Zira"];

  const langMatches = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(targetLang.toLowerCase())
  );

  for (const name of preferredNames) {
    const found = langMatches.find((v) =>
      v.name.toLowerCase().includes(name.toLowerCase())
    );
    if (found) return found;
  }

  return (
    langMatches[0] ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en")) ??
    null
  );
}

export function speakEnglish(
  text: string,
  options: {
    accent: "US" | "UK";
    mode?: SpeechMode;
    onEnd?: () => void;
  }
): void {
  const clean = text.trim();
  if (!clean || !isSpeechSupported()) {
    options.onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = options.accent === "UK" ? "en-GB" : "en-US";
  utterance.rate =
    options.mode === "slow" ? 0.65 : options.mode === "example" ? 0.9 : 0.94;
  utterance.pitch = 1.04;

  const voice = pickBestVoice(options.accent);
  if (voice) {
    utterance.voice = voice;
  }

  if (options.onEnd) {
    utterance.onend = () => options.onEnd?.();
    utterance.onerror = () => options.onEnd?.();
  }

  window.speechSynthesis.speak(utterance);
}

/** Synthesizes a warm xylophone/bell chord via Web Audio API for kid-friendly quiz feedback */
export function playQuizChime(correct: boolean): void {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  let ctx: AudioContext;
  try {
    ctx = new AudioCtx();
  } catch (reason) {
    console.warn("无法初始化闯关音效", reason);
    return;
  }

  let cleanupTimer: ReturnType<typeof setTimeout> | undefined;
  const release = async () => {
    if (cleanupTimer === undefined) return;
    clearTimeout(cleanupTimer);
    cleanupTimer = undefined;
    try {
      await ctx.close();
    } catch (reason) {
      console.warn("无法关闭闯关音效", reason);
    }
  };
  cleanupTimer = setTimeout(release, 2000);

  try {
    const notes = correct ? [523.25, 659.25, 783.99, 1046.5] : [311.13, 277.18];
    const step = correct ? 0.08 : 0.14;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = correct ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * step);

      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * step);
      gain.gain.exponentialRampToValueAtTime(
        0.16,
        ctx.currentTime + idx * step + 0.02
      );
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + idx * step + 0.35
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      if (idx === notes.length - 1) osc.onended = release;
      osc.start(ctx.currentTime + idx * step);
      osc.stop(ctx.currentTime + idx * step + 0.36);
    });
  } catch (reason) {
    void release();
    console.warn("无法播放闯关音效", reason);
  }
}
