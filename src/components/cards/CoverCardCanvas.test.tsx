import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CoverCardCanvas, selectCoverCards, TailCardCanvas } from "./CoverCardCanvas";

const project = {
  title: "ElectroencephalographyAndCounterrevolutionaries",
  topic: "日常生活",
  totalCards: 1,
  watermarkText: "My vocabulary",
};

describe("print cover and learning plan", () => {
  it("passes only four featured cards and their display fields to the cover", () => {
    const cards = ["one", "two", "three", "four", "five", "six"].map((word, index) => ({
      id: word, word, meaningZh: "", exampleEn: "Not shown on the cover",
      imageUrl: index === 2 || index === 5 ? `${word}.png` : null,
    }));
    const featured = selectCoverCards(cards);
    expect(featured.map((card) => card.word)).toEqual(["three", "six", "one", "two"]);
    expect(featured[0]).toStrictEqual({ id: "three", word: "three", meaningZh: "", imageUrl: "three.png" });
    expect(selectCoverCards(featured)).toStrictEqual(featured);
  });

  it.each(["cover", "tail"])("scales only the %s preview and preserves the exported content", (side) => {
    const render = (variant: "preview" | "xhs", showWatermark = true) => {
      const props = { ...project, variant, design: { showWatermark } };
      return renderToStaticMarkup(side === "cover"
        ? <CoverCardCanvas {...props} accent="UK" cards={[{ id: "one", word: "appointment", meaningZh: "预约" }]} />
        : <TailCardCanvas {...props} />);
    };
    const preview = render("preview");
    const exported = render("xhs");
    expect(preview).toContain("cover-card-preview");
    expect(exported).not.toContain("cover-card-preview");
    expect(exported).toContain("width:621px;height:828px");
    for (const markup of [preview, exported]) {
      expect(markup).toContain(`data-cover-card="${side}"`);
      expect(markup).toContain(project.title);
      expect(markup).toContain(project.topic);
      expect(markup).toContain(project.watermarkText);
      expect(markup).toContain(side === "cover" ? "appointment" : "学习小计划");
    }
    expect(render("xhs", false)).not.toContain(project.watermarkText);
  });
});
