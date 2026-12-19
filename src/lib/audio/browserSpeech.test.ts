import { afterEach, describe, expect, it, vi } from "vitest";
import { playQuizChime } from "./browserSpeech";

function mockAudio() {
  vi.useFakeTimers();
  const close = vi.fn().mockResolvedValue(undefined);
  const notes: Array<{ onended?: () => void }> = [];
  const createOscillator = vi.fn(() => {
    const note = {
      onended: undefined,
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(), start: vi.fn(), stop: vi.fn(),
    };
    notes.push(note);
    return note;
  });
  class MockAudioContext {
    currentTime = 0;
    close = close;
    createOscillator = createOscillator;
    createGain() {
      return { connect: vi.fn(), gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() } };
    }
  }
  vi.stubGlobal("window", { AudioContext: MockAudioContext });
  return { close, notes, createOscillator };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("quiz chime lifecycle", () => {
  it.each([[true, 4], [false, 2]] as const)("releases the context after the last note (correct=%s)", (correct, count) => {
    const { notes, close } = mockAudio();
    playQuizChime(correct);
    expect(notes).toHaveLength(count);
    for (const note of notes.slice(0, -1)) note.onended?.();
    expect(close).not.toHaveBeenCalled();
    notes.at(-1)?.onended?.();
    expect(close).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cleans up blocked playback even without an ended event", () => {
    const { notes, close } = mockAudio();
    playQuizChime(false);
    vi.advanceTimersByTime(2000);
    expect(close).toHaveBeenCalledTimes(1);
    notes.at(-1)?.onended?.();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("releases a partially initialized context without interrupting the quiz", () => {
    const { createOscillator, close } = mockAudio();
    const warning = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    createOscillator.mockImplementationOnce(() => { throw new Error("audio unavailable"); });
    expect(() => playQuizChime(true)).not.toThrow();
    expect(close).toHaveBeenCalledTimes(1);
    expect(warning).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });
});
