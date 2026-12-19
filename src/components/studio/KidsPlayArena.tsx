"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
} from "lucide-react";
import {
  WordCardCanvas,
  type WordCardData,
} from "@/components/cards/WordCardCanvas";
import type { CardDesignConfig } from "@/lib/theme/cardTemplates";
import { ReviewSession } from "@/components/studio/ReviewSession";
import { buildQuizOptions } from "@/lib/vocab/quizOptions";
import {
  playQuizChime,
  speakEnglish,
  stopSpeech,
} from "@/lib/audio/browserSpeech";

export interface KidsPlayArenaProps {
  projectId: string;
  title: string;
  topic: string;
  accent: "US" | "UK";
  watermarkText: string;
  design: CardDesignConfig;
  cards: WordCardData[];
  learningProfile?: string;
}

export function KidsPlayArena({
  projectId,
  title,
  topic,
  accent,
  watermarkText,
  design,
  cards,
  learningProfile = "preschool",
}: KidsPlayArenaProps) {
  const [mode, setMode] = useState<"review" | "flashcard" | "quiz">(
    learningProfile === "preschool" || learningProfile === "school" ? "flashcard" : "review"
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [activeSyllable, setActiveSyllable] = useState<number | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);

  // Quiz state
  const [quizRound, setQuizRound] = useState(0);
  const [acorns, setAcorns] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<"idle" | "correct" | "wrong">("idle");
  const [selectedWrongId, setSelectedWrongId] = useState<string | null>(null);
  const [quizFinished, setQuizFinished] = useState(false);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bounceTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimers = useCallback(() => {
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    highlightTimer.current = null;
    if (bounceTimer.current) clearInterval(bounceTimer.current);
    bounceTimer.current = null;
    stopSpeech();
  }, []);

  function switchMode(next: typeof mode) {
    if (mode === next) return;
    clearTimers();
    setActiveSyllable(null);
    setMode(next);
  }

  const goToCard = useCallback((index: number) => {
    clearTimers();
    setActiveSyllable(null);
    setCurrentIdx(Math.min(cards.length - 1, Math.max(0, index)));
    setFlipped(false);
  }, [cards.length, clearTimers]);

  const currentCard = cards[currentIdx];

  const speakCardWithBounce = useCallback(
    (card: WordCardData, speed: "slow" | "normal") => {
      clearTimers();
      const sylCount = Math.max(1, card.syllables.length);
      if (speed === "slow" && sylCount > 1) {
        let step = 0;
        setActiveSyllable(0);
        bounceTimer.current = setInterval(() => {
          step += 1;
          if (step >= sylCount) {
            if (bounceTimer.current) clearInterval(bounceTimer.current);
            bounceTimer.current = null;
            setActiveSyllable(null);
          } else {
            setActiveSyllable(step);
          }
        }, 420);
      } else {
        setActiveSyllable(0);
        highlightTimer.current = setTimeout(() => setActiveSyllable(null), 550);
      }

      speakEnglish(card.word, { accent, mode: speed });
    },
    [accent, clearTimers]
  );

  // Keyboard shortcuts in flashcard mode
  useEffect(() => {
    if (mode !== "flashcard" || !currentCard) return;
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || target?.closest("input, textarea, select, button, a, [contenteditable=true], [role=button]")) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goToCard(currentIdx + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToCard(currentIdx - 1);
      } else if (e.key === " ") {
        e.preventDefault();
        setFlipped(!flipped);
        if (!flipped && autoSpeak) speakCardWithBounce(currentCard, "normal");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, currentCard, currentIdx, flipped, autoSpeak, speakCardWithBounce, goToCard]);

  useEffect(() => clearTimers, [clearTimers]);

  const quizTarget = cards[quizRound];
  const quizOptions = useMemo(
    () => buildQuizOptions(cards, quizRound),
    [cards, quizRound]
  );
  const canQuiz = quizOptions.length > 1;
  const textOnlyQuiz = quizOptions.every((option) => !option.imageUrl);

  useEffect(() => {
    if (mode !== "quiz" || !quizTarget || quizFinished || feedback === "wrong") return;
    const timer = setTimeout(() => {
      if (feedback === "idle") {
        speakEnglish(quizTarget.word, { accent, mode: "normal" });
      } else if (quizRound + 1 >= cards.length) {
        setQuizFinished(true);
      } else {
        setQuizRound(quizRound + 1);
        setFeedback("idle");
      }
    }, feedback === "correct" ? 1150 : 250);
    return () => clearTimeout(timer);
  }, [accent, cards.length, feedback, mode, quizFinished, quizRound, quizTarget]);

  function restartQuiz() {
    setQuizRound(0);
    setAcorns(0);
    setStreak(0);
    setFeedback("idle");
    setSelectedWrongId(null);
    setQuizFinished(false);
  }

  function handleQuizPick(picked: WordCardData) {
    if (!quizTarget || feedback === "correct") return;

    if (picked.id === quizTarget.id) {
      playQuizChime(true);
      setFeedback("correct");
      setAcorns((a) => a + 1);
      setStreak((s) => s + 1);
      setSelectedWrongId(null);
    } else {
      playQuizChime(false);
      setFeedback("wrong");
      setStreak(0);
      setSelectedWrongId(picked.id);
      speakEnglish(quizTarget.word, { accent, mode: "slow" });
    }
  }

  if (cards.length === 0) {
    return (
      <div className="rounded-3xl border border-cream-border bg-cream-card p-10 text-center">
        <p className="text-acorn-brown">该项目暂无词卡，请先生成词表。</p>
        <Link
          href={`/projects/${projectId}`}
          className="mt-4 inline-flex items-center gap-1 rounded-xl bg-acorn-brown px-4 py-2 text-xs font-semibold text-cream-paper"
        >
          返回工作台
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Play Bar */}
      <div className="studio-surface flex flex-wrap items-center justify-between gap-3 rounded-3xl p-3 sm:px-5 sm:py-4">
        <div className="flex min-w-0 flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
          <Link
            href={`/projects/${projectId}`}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-cream-border bg-cream-paper px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-ink-brown transition-colors hover:border-forest-green/40 hover:text-forest-green"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回编辑
          </Link>
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <h1 className="text-base font-bold text-ink-brown sm:text-lg">
              {title} · 学习空间
            </h1>
            <p className="text-xs text-misty-gray">
              专注复习、翻卡跟读或听音闯关，按自己的节奏积累。
            </p>
          </div>
        </div>

        <div className="grid w-full grid-cols-2 gap-1 rounded-2xl border border-cream-border bg-cream-paper p-1 sm:inline-flex sm:w-auto sm:flex-wrap" role="group" aria-label="学习模式">
          <button type="button" aria-pressed={mode === "review"} onClick={() => switchMode("review")}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition-all sm:px-4 sm:text-sm ${mode === "review" ? "bg-forest-green text-white shadow-xs" : "text-ink-brown hover:bg-cream-card"}`}>
            <BookOpen className="h-4 w-4" />专注复习
          </button>
          <button
            type="button"
            aria-pressed={mode === "flashcard"}
            onClick={() => switchMode("flashcard")}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition-all sm:px-4 sm:text-sm ${
              mode === "flashcard"
                ? "bg-forest-green text-white shadow-xs"
                : "text-ink-brown hover:bg-cream-card"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            翻卡点读
          </button>
          <button
            type="button"
            aria-pressed={mode === "quiz"}
            disabled={!canQuiz}
            aria-describedby={canQuiz ? undefined : "quiz-requirement"}
            onClick={() => switchMode("quiz")}
            className={`col-span-2 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
              mode === "quiz"
                ? "bg-coral-red text-white shadow-xs"
                : "text-ink-brown hover:bg-cream-card"
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            听音找图闯关
          </button>
        </div>
        {!canQuiz && (
          <p id="quiz-requirement" className="w-full text-sm text-acorn-brown">
            听音闯关需要至少 2 个不同的单词或短语。可以先翻卡或专注复习。
          </p>
        )}
      </div>

      <ReviewSession active={mode === "review"} cards={cards} accent={accent} />
      {mode !== "review" && (mode === "flashcard" && currentCard ? (
        /* INTERACTIVE FLIP FLASHCARD ARENA */
        <div className="mx-auto max-w-xl space-y-5">
          {/* Progress Acorn Trail */}
          <div className="flex items-center justify-between px-2 text-xs font-semibold text-acorn-brown">
            <span>
              第 {currentIdx + 1} / {cards.length} 张 ·{" "}
              {flipped ? "背面：拼读与例句" : "正面：看图猜一猜（点击翻转）"}
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-misty-gray">
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={(e) => setAutoSpeak(e.target.checked)}
                className="accent-acorn-brown"
              />
              翻面自动朗读
            </label>
          </div>

          <div
            onClick={() => {
              const nextFlipped = !flipped;
              setFlipped(nextFlipped);
              if (nextFlipped && autoSpeak) {
                speakCardWithBounce(currentCard, "normal");
              }
            }}
            role="button"
            aria-label={flipped ? "翻回词卡正面" : "翻开词卡查看答案"}
            aria-pressed={flipped}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                const nextFlipped = !flipped;
                setFlipped(nextFlipped);
                if (nextFlipped && autoSpeak) {
                  speakCardWithBounce(currentCard, "normal");
                }
              }
            }}
            className="mx-auto max-w-[400px] cursor-pointer transition-transform duration-300 hover:scale-[1.01] active:scale-[0.99]"
          >
            <WordCardCanvas
              card={currentCard}
              topic={topic}
              accent={accent}
              watermarkText={watermarkText}
              cardIndex={currentIdx}
              totalCards={cards.length}
              variant="preview"
              face={flipped ? "full" : "front"}
              design={design}
              activeSyllableIndex={activeSyllable}
            />
          </div>

          {/* Big Kid-Friendly Audio & Navigation Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => speakCardWithBounce(currentCard, "slow")}
              className="inline-flex items-center gap-2 rounded-2xl border border-cream-border bg-cream-card px-4 py-3 text-xs font-bold text-acorn-brown shadow-xs hover:border-acorn-brown"
            >
              🐢 慢速拼读
            </button>
            <button
              type="button"
              onClick={() => speakCardWithBounce(currentCard, "normal")}
              className="inline-flex items-center gap-2 rounded-2xl bg-coral-red px-5 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95"
            >
              <Volume2 className="h-4 w-4" />
              点读单词
            </button>
            {currentCard.exampleEn && (
              <button
                type="button"
                onClick={() =>
                  speakEnglish(currentCard.exampleEn, {
                    accent,
                    mode: "example",
                  })
                }
                className="inline-flex items-center gap-2 rounded-2xl border border-forest-green/40 bg-forest-green-soft px-4 py-3 text-xs font-bold text-forest-green hover:opacity-90"
              >
                💬 朗读例句
              </button>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={currentIdx <= 0}
              onClick={() => {
                goToCard(currentIdx - 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-cream-border bg-cream-card px-5 py-2.5 text-sm font-bold text-acorn-brown hover:bg-cream-paper disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              上一张
            </button>

            <select aria-label="切换词卡" value={currentIdx} onChange={(event) => goToCard(Number(event.target.value))} className="min-h-11 max-w-[120px] rounded-xl border border-cream-border bg-white px-2 text-sm text-acorn-brown">
              {cards.map((item, index) => <option key={item.id} value={index}>{index + 1}. {item.word}</option>)}
            </select>

            <button
              type="button"
              disabled={currentIdx >= cards.length - 1}
              onClick={() => {
                goToCard(currentIdx + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-acorn-brown px-5 py-2.5 text-sm font-bold text-cream-paper hover:bg-acorn-brown-light disabled:opacity-40"
            >
              下一张
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : quizFinished ? (
        /* QUIZ VICTORY TROPHY SCREEN */
        <div className="mx-auto max-w-lg rounded-3xl border-2 border-amber-300 bg-gradient-to-b from-[#FFFDF5] to-[#FDF4E2] p-8 text-center shadow-md">
          <Trophy className="mx-auto h-14 w-14 text-amber-500" />
          <h2 className="mt-3 text-2xl font-extrabold text-acorn-brown">
            太棒啦！全部闯关成功！🎉
          </h2>
          <p className="mt-2 text-sm text-ink-brown/80">
            宝贝一共收集了{" "}
            <span className="font-phonics text-xl font-extrabold text-coral-red">
              {acorns}
            </span>{" "}
            颗小橡果 🌰！
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-1 text-2xl">
            {Array.from({ length: Math.min(8, acorns) }).map((_, i) => (
              <span key={i}>🌰</span>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={restartQuiz}
              className="inline-flex items-center gap-2 rounded-2xl bg-coral-red px-6 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95"
            >
              <RotateCcw className="h-4 w-4" />
              再来挑战一轮
            </button>
            <button
              type="button"
              onClick={() => switchMode("flashcard")}
              className="rounded-2xl border border-cream-border bg-white px-5 py-3 text-sm font-bold text-acorn-brown"
            >
              回到翻卡复习
            </button>
          </div>
        </div>
      ) : (
        /* LISTEN & PICK QUIZ ARENA */
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-cream-border bg-cream-card p-3 shadow-xs sm:p-5">
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-3">
              <button
                type="button"
                onClick={() =>
                  quizTarget &&
                  speakEnglish(quizTarget.word, { accent, mode: "normal" })
                }
                className="inline-flex min-h-11 grow items-center justify-center gap-1.5 rounded-2xl bg-coral-red px-2 py-2 text-sm font-extrabold text-white shadow-sm transition-transform active:scale-95 sm:px-5 sm:py-3"
              >
                <Volume2 className="h-5 w-5" />
                再听一遍题目
              </button>
              <button
                type="button"
                onClick={() =>
                  quizTarget &&
                  speakEnglish(quizTarget.word, { accent, mode: "slow" })
                }
                className="min-h-11 grow rounded-2xl border border-cream-border bg-cream-paper px-2 py-2 text-xs font-bold text-acorn-brown sm:px-4 sm:py-3"
              >
                🐢 慢速提示
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-acorn-brown sm:gap-4">
              <span>
                进度：{quizRound + 1} / {cards.length}
              </span>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800">
                🌰 {acorns} 颗
              </span>
              {streak >= 2 && (
                <span className="rounded-full bg-forest-green-soft px-3 py-1 text-forest-green">
                  🔥 连对 {streak} 题
                </span>
              )}
            </div>
          </div>

          {feedback === "correct" && quizTarget && (
            <div className="rounded-2xl bg-forest-green-soft px-5 py-3 text-center text-sm font-bold text-forest-green [overflow-wrap:anywhere]">
              🎉 答对啦！这就是 <span className="font-phonics text-lg">{quizTarget.word}</span>（{quizTarget.meaningZh}）！+1 颗小橡果 🌰
            </div>
          )}
          {feedback === "wrong" && (
            <div className="rounded-2xl bg-amber-100 px-5 py-3 text-center text-sm font-bold text-amber-800">
              👂 再仔细听一遍发音，换一张试试看哦～
            </div>
          )}

          <div
            role="group"
            aria-label="听音选项"
            className={`grid gap-2 sm:grid-cols-2 sm:gap-4 ${textOnlyQuiz ? "grid-cols-1" : "grid-cols-2"}`}
          >
            {quizOptions.map((option) => {
              const isCorrectRevealed =
                feedback === "correct" && option.id === quizTarget?.id;
              const isWrongPicked =
                feedback === "wrong" && selectedWrongId === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleQuizPick(option)}
                  className={`group min-w-0 rounded-3xl border-3 p-1.5 [overflow-wrap:anywhere] transition-all active:scale-[0.98] sm:p-3 ${
                    isCorrectRevealed
                      ? "border-forest-green bg-forest-green-soft shadow-md"
                      : isWrongPicked
                        ? "border-coral-red bg-coral-red-soft/50"
                        : "border-cream-border bg-cream-card hover:-translate-y-0.5 hover:border-acorn-brown/60 hover:shadow-md"
                  }`}
                >
                  <div className={`flex items-center justify-center rounded-2xl bg-[#FAF3E2] p-2 sm:min-h-44 sm:p-3 ${textOnlyQuiz ? "min-h-12" : "min-h-32"}`}>
                    {option.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={option.imageUrl}
                        alt={option.word}
                        className="max-h-28 max-w-full object-contain transition-transform group-hover:scale-105 sm:max-h-38"
                        style={{ mixBlendMode: "multiply" }}
                      />
                    ) : (
                      <span className="min-w-0 font-phonics text-lg font-bold text-acorn-brown sm:text-2xl">
                        {option.word}
                      </span>
                    )}
                  </div>
                  {isCorrectRevealed && (
                    <p className="mt-2 font-phonics text-lg font-extrabold text-forest-green">
                      ✓ {option.word} · {option.meaningZh}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
