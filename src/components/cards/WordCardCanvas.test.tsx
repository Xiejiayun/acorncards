import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WordCardCanvas, type WordCardData } from "./WordCardCanvas";
import {
  designConfigToQueryString,
  normalizeCardDesign,
  parseDesignFromSearchParams,
  type CardTemplateId,
} from "@/lib/theme/cardTemplates";

const card: WordCardData = {
  id: "sample", word: "opportunity", phoneticUS: "/ˌɑːpərˈtuːnəti/", phoneticUK: "/ˌɒpəˈtjuːnəti/",
  ipaVerified: true, syllables: [], meaningZh: "机会", partOfSpeech: "n.",
  exampleEn: "This project is an opportunity to learn.", exampleZh: "这个项目是一个学习的机会。",
};
const textTemplates: CardTemplateId[] = [
  "editorial",
  "study-notes",
  "travel-notes",
  "high-contrast",
  "cornell-memo",
  "executive-brief",
  "boarding-pass",
  "zen-serif",
];

const newIllustratedTemplates: CardTemplateId[] = [
  "picture-stamp",
  "chalkboard-class",
];

describe("word card backgrounds", () => {
  const props = { card, topic: "Work", accent: "UK", watermarkText: "Cards" } as const;

  it.each(["storybook", "editorial"] as const)("keeps the %s backdrop separate from the study content on both sides", (template) => {
    const design = { template, background: "acorn-grove" } as const;
    for (const variant of ["preview", "xhs", "pdf"] as const) {
      for (const face of ["front", "back", "full"] as const) {
        const html = renderToStaticMarkup(<WordCardCanvas {...props} card={{ ...card, imageUrl: "/apple.png" }} design={design} variant={variant} face={face} />);
        const backdrop = html.match(/<img [^>]*data-card-background="acorn-grove"[^>]*>/g);
        expect(backdrop).toHaveLength(1);
        expect(backdrop![0]).toContain('alt=""');
        expect(backdrop![0]).toContain('src="/card-backgrounds/acorn-grove.webp"');
        expect(backdrop![0]).toContain(`loading="${variant === "preview" ? "lazy" : "eager"}"`);
        if (template === "storybook" && face !== "back") expect(html).toContain('src="/apple.png"');
        if (face !== "front") expect(html).toContain(card.meaningZh);
      }
    }
  });

  it("keeps legacy cards and high-contrast cards free of background images", () => {
    expect(renderToStaticMarkup(<WordCardCanvas {...props} />)).not.toContain("/card-backgrounds/");
    const clear = renderToStaticMarkup(<WordCardCanvas {...props} design={{ template: "high-contrast", background: "shell-bay" }} />);
    expect(clear).not.toContain("/card-backgrounds/");
    expect(clear).toContain("background-color:#FFFFFF");
  });

  it("round-trips a background, including an explicit reset over an existing selection", () => {
    const saved = normalizeCardDesign({ background: "kite-sky" });
    const query = (background: "none" | "shell-bay") => Object.fromEntries(
      new URLSearchParams(designConfigToQueryString({ ...saved, background }))
    );
    expect(parseDesignFromSearchParams({}, saved).background).toBe("kite-sky");
    expect(parseDesignFromSearchParams(query("none"), saved).background).toBe("none");
    expect(parseDesignFromSearchParams(query("shell-bay"), saved).background).toBe("shell-bay");
    expect(parseDesignFromSearchParams({ background: "unknown" }, saved).background).toBe("none");
  });
});

describe("text-first cards and print faces", () => {
  it.each(["storybook", "editorial"] as const)("scales %s only inside interactive previews", (template) => {
    const props = { card, topic: "Work", accent: "UK", watermarkText: "Cards", template } as const;
    expect(renderToStaticMarkup(<WordCardCanvas {...props} />)).toContain('class="word-card-preview"');
    for (const variant of ["pdf", "xhs"] as const) {
      const output = renderToStaticMarkup(<WordCardCanvas {...props} variant={variant} />);
      expect(output).not.toContain("word-card-preview");
      expect(output).toContain(`data-card-template="${template}"`);
    }
  });

  it.each(textTemplates)("renders %s with complete study content without requiring an illustration", (template) => {
    const markup = renderToStaticMarkup(<WordCardCanvas card={card} topic="Working together" accent="UK" watermarkText="My vocabulary" design={{ template }} variant="xhs" />);
    expect(markup).toContain('width:621px;height:828px');
    expect(markup).toContain(card.word);
    expect(markup).toContain(card.phoneticUK);
    expect(markup).toContain(card.meaningZh);
    expect(markup).toContain(card.exampleEn);
    expect(markup).not.toContain("水彩插画占位");
  });

  it.each(textTemplates)("keeps answers off the %s recall front and shows them on the back", (template) => {
    const front = renderToStaticMarkup(<WordCardCanvas card={card} topic="Work" accent="US" watermarkText="" design={{ template }} face="front" variant="pdf" />);
    expect(front).toContain(card.word);
    expect(front).not.toContain(card.meaningZh);
    expect(front).not.toContain(card.exampleEn);
    const back = renderToStaticMarkup(<WordCardCanvas card={card} topic="Work" accent="US" watermarkText="" design={{ template }} face="back" variant="pdf" />);
    expect(back).toContain(card.meaningZh);
    expect(back).toContain(card.exampleEn);
  });

  it.each(newIllustratedTemplates)("renders illustrated template %s cleanly for xhs and pdf", (template) => {
    const xhs = renderToStaticMarkup(<WordCardCanvas card={card} topic="Classroom" accent="US" watermarkText="AcornCards" design={{ template, palette: "botanical-sage" }} variant="xhs" />);
    expect(xhs).toContain(`data-card-template="${template}"`);
    expect(xhs).toContain(card.word);
    expect(xhs).toContain(card.meaningZh);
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
