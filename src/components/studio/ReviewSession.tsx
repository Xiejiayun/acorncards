"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Eye, RotateCcw, Volume2 } from "lucide-react";
import type { WordCardData } from "@/components/cards/WordCardCanvas";
import { speakEnglish, stopSpeech } from "@/lib/audio/browserSpeech";
import {
  createReviewSession,
  rateReviewCard,
  repeatMissedCards,
} from "@/lib/vocab/reviewSession";

export function ReviewSession({
  active,
  cards,
  accent,
}: {
  active: boolean;
  cards: WordCardData[];
  accent: "US" | "UK";
}) {
  const [session, setSession] = useState(() =>
    createReviewSession(cards.map((card) => card.id)),
  );
  const [revealed, setRevealed] = useState(false);
  const revealButton = useRef<HTMLButtonElement>(null);
  const completionHeading = useRef<HTMLHeadingElement>(null);
  const answerHeading = useRef<HTMLParagraphElement>(null);
  const cardMap = useMemo(
    () => new Map(cards.map((card) => [card.id, card])),
    [cards],
  );
  const card = cardMap.get(session.queue[session.position]);
  const complete = session.position >= session.queue.length;

  const rate = useCallback(
    (remembered: boolean) => {
      if (!revealed || complete) return;
      stopSpeech();
      setSession((current) => rateReviewCard(current, remembered));
      setRevealed(false);
    },
    [revealed, complete],
  );

  useEffect(() => {
    if (!active) return;
    if (complete) completionHeading.current?.focus();
    else if (revealed) answerHeading.current?.focus();
    else revealButton.current?.focus();
  }, [active, complete, revealed, session.position, session.round]);

  useEffect(() => {
    if (!active) return;
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        event.repeat ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        target?.closest(
          "input, textarea, select, button, a, [contenteditable=true], [role=button]",
        )
      )
        return;
      if (event.key === " " && !revealed && !complete) {
        event.preventDefault();
        setRevealed(true);
      } else if (event.key === "1" && revealed) rate(false);
      else if (event.key === "2" && revealed) rate(true);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, revealed, complete, rate]);

  function restart(onlyMissed: boolean) {
    stopSpeech();
    setSession((current) =>
      onlyMissed
        ? repeatMissedCards(current)
        : createReviewSession(cards.map((item) => item.id)),
    );
    setRevealed(false);
  }

  if (!active) return null;
  if (cards.length === 0)
    return <p className="p-8 text-center">添加词卡后，就可以开始专注复习。</p>;

  return (
    <section className="mx-auto max-w-3xl space-y-5" aria-label="专注复习">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-brown">
          <span>
            第 {session.round} 轮 · 已复习 {session.position} /{" "}
            {session.queue.length}
          </span>
          <span>
            本次已掌握 {session.mastered.length} / {cards.length}
          </span>
        </div>
        <progress
          value={session.position}
          max={session.queue.length || 1}
          aria-label="本轮复习进度"
          className="h-2 w-full appearance-none overflow-hidden rounded-full bg-cream-border [&::-webkit-progress-bar]:bg-cream-border [&::-webkit-progress-value]:bg-forest-green [&::-moz-progress-bar]:bg-forest-green"
        />
      </div>

      {complete ? (
        <div className="studio-surface rounded-3xl p-8 text-center sm:p-12">
          <Check
            aria-hidden="true"
            className="mx-auto mb-4 h-10 w-10 text-forest-green"
          />
          <h2
            ref={completionHeading}
            tabIndex={-1}
            className="text-2xl font-bold text-ink-brown focus:outline-none"
          >
            {session.missed.length
              ? "这一轮完成了，继续巩固一下"
              : "本次词卡全部复习完成"}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-misty-gray">
            {session.missed.length
              ? `还有 ${session.missed.length} 张想再练习。按自己的节奏，再看一轮。`
              : "试着用刚学过的词说一句话，让它成为自己的表达。"}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {session.missed.length > 0 && (
              <button
                type="button"
                onClick={() => restart(true)}
                className="studio-primary min-h-12 px-6 py-3 text-base font-semibold"
              >
                只复习待巩固的 {session.missed.length} 张
              </button>
            )}
            <button
              type="button"
              onClick={() => restart(false)}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-cream-border bg-cream-card px-6 py-3 text-base font-semibold text-ink-brown hover:border-forest-green/40"
            >
              <RotateCcw className="h-4 w-4" />
              重新复习全部
            </button>
          </div>
        </div>
      ) : card ? (
        <div className="studio-surface rounded-3xl p-6 sm:p-10">
          <p className="text-xs font-bold tracking-[0.14em] text-forest-green uppercase">
            ACTIVE RECALL · 先回想含义，再查看答案
          </p>
          <div className="my-7 flex flex-wrap items-center justify-between gap-4">
            <h2 className="min-w-0 break-words font-sans text-4xl leading-tight font-bold tracking-tight text-ink-brown sm:text-5xl">
              {card.word}
            </h2>
            <button
              type="button"
              onClick={() =>
                speakEnglish(card.word, { accent, mode: "normal" })
              }
              aria-label={`朗读 ${card.word}`}
              className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-cream-border bg-cream-paper px-4 py-3 text-base font-semibold text-forest-green transition-colors hover:bg-forest-green-soft"
            >
              <Volume2 className="h-5 w-5" />
              听发音
            </button>
          </div>
          <p className="font-ipa text-xl text-forest-green">
            {accent === "UK"
              ? card.phoneticUK || card.phoneticUS
              : card.phoneticUS || card.phoneticUK}
          </p>

          {revealed ? (
            <div
              className="mt-7 space-y-5 border-t border-cream-border pt-6"
              aria-live="polite"
            >
              <p
                ref={answerHeading}
                tabIndex={-1}
                className="text-2xl leading-relaxed font-semibold text-ink-brown focus:outline-none"
              >
                <span className="mr-2 text-base font-normal text-forest-green">
                  {card.partOfSpeech}
                </span>
                {card.meaningZh || "还没有释义，可返回工作台补充。"}
              </p>
              {card.exampleEn && (
                <div className="rounded-2xl border border-cream-border bg-cream-paper p-5">
                  <p className="font-sans text-lg leading-relaxed text-ink-brown">
                    {card.exampleEn}
                  </p>
                  {card.exampleZh && (
                    <p className="mt-2 text-base leading-relaxed text-misty-gray">
                      {card.exampleZh}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      speakEnglish(card.exampleEn, { accent, mode: "example" })
                    }
                    className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-forest-green hover:underline"
                  >
                    <Volume2 className="h-4 w-4" />
                    朗读例句
                  </button>
                </div>
              )}
              <p className="text-sm text-misty-gray">
                根据刚才的回想，给自己一个判断：
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => rate(false)}
                  className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-forest-green/40 bg-cream-paper px-5 py-3 text-lg font-semibold text-ink-brown transition-colors hover:border-forest-green hover:bg-forest-green-soft"
                >
                  <RotateCcw className="h-5 w-5" />
                  再练习 <kbd className="ml-2 text-xs opacity-70">1</kbd>
                </button>
                <button
                  type="button"
                  onClick={() => rate(true)}
                  className="studio-primary inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-lg font-semibold"
                >
                  <Check className="h-5 w-5" />
                  已掌握 <kbd className="ml-2 text-xs opacity-70">2</kbd>
                </button>
              </div>
            </div>
          ) : (
            <button
              ref={revealButton}
              type="button"
              aria-label={`查看 ${card.word} 的答案`}
              onClick={() => setRevealed(true)}
              className="studio-primary mt-8 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-lg font-semibold"
            >
              <Eye className="h-5 w-5" />
              查看答案
            </button>
          )}
        </div>
      ) : null}
      <p className="text-center text-sm leading-relaxed text-misty-gray">
        切换模式会保留进度，刷新或离开学习页后重置。空格查看答案，1 再练习，2 已掌握；也可用
        Tab 选择按钮。
      </p>
    </section>
  );
}
