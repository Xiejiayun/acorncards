import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WordCardCanvas, type WordCardData } from "./WordCardCanvas";
import type { CardTemplateId } from "@/lib/theme/cardTemplates";

const card: WordCardData = {
  id: "sample", word: "opportunity", phoneticUS: "/ˌɑːpərˈtuːnəti/", phoneticUK: "/ˌɒpəˈtjuːnəti/",
  ipaVerified: true, syllables: [], meaningZh: "机会", partOfSpeech: "n.",
  exampleEn: "This project is an opportunity to learn.", exampleZh: "这个项目是一个学习的机会。",
};
const templates: CardTemplateId[] = ["editorial", "study-notes", "travel-notes", "high-contrast"];

describe("text-first cards and print faces", () => {
  it.each(templates)("renders %s with complete study content without requiring an illustration", (template) => {
    const markup = renderToStaticMarkup(<WordCardCanvas card={card} topic="Working together" accent="UK" watermarkText="My vocabulary" design={{ template }} variant="xhs" />);
    expect(markup).toContain('width:621px;height:828px');
    expect(markup).toContain(card.word);
    expect(markup).toContain(card.phoneticUK);
    expect(markup).toContain(card.meaningZh);
    expect(markup).toContain(card.exampleEn);
    expect(markup).not.toContain("水彩插画占位");
  });

  it.each(templates)("keeps answers off the %s recall front and shows them on the back", (template) => {
    const front = renderToStaticMarkup(<WordCardCanvas card={card} topic="Work" accent="US" watermarkText="" design={{ template }} face="front" variant="pdf" />);
    expect(front).toContain(card.word);
    expect(front).not.toContain(card.meaningZh);
    expect(front).not.toContain(card.exampleEn);
    const back = renderToStaticMarkup(<WordCardCanvas card={card} topic="Work" accent="US" watermarkText="" design={{ template }} face="back" variant="pdf" />);
    expect(back).toContain(card.meaningZh);
    expect(back).toContain(card.exampleEn);
  });

  it("honors hidden fields for self-testing and fixes clear-read colors independently of selected palette", () => {
    const markup = renderToStaticMarkup(<WordCardCanvas card={card} topic="Work" accent="US" watermarkText="Private watermark" design={{
      template: "high-contrast", palette: "strawberry-milk", showIpa: false, showMeaning: false, showExample: false, showWatermark: false,
    }} />);
    expect(markup).toContain('data-card-palette="graphite"');
    expect(markup).toContain('color:#111111');
    expect(markup).not.toContain(card.phoneticUS);
    expect(markup).not.toContain(card.meaningZh);
    expect(markup).not.toContain(card.exampleEn);
    expect(markup).not.toContain("Private watermark");
  });
});
