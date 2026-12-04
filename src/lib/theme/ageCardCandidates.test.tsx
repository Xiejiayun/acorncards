import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WordCardCanvas } from "@/components/cards/WordCardCanvas";
import {
  AGE_CARD_CANDIDATES,
  PROFILE_DEMO_CARDS,
  findMatchingCandidate,
  getCandidateById,
  getCandidatesForProfile,
} from "@/lib/theme/ageCardCandidates";
import {
  CARD_PALETTE_IDS,
  CARD_TEMPLATE_IDS,
  normalizeCardDesign,
} from "@/lib/theme/cardTemplates";
import {
  LEARNING_PROFILE_IDS,
  getProfileCardDesign,
} from "@/lib/vocab/learningProfiles";

const VALID_TEMPLATES = new Set<string>(CARD_TEMPLATE_IDS);
const VALID_PALETTES = new Set<string>(CARD_PALETTE_IDS);

describe("age-group word card candidate proposals", () => {
  it.each(LEARNING_PROFILE_IDS)(
    "provides at least 10 distinct, valid candidate designs for profile %s",
    (profileId) => {
      const candidates = getCandidatesForProfile(profileId);
      expect(candidates.length).toBeGreaterThanOrEqual(10);

      const ids = new Set<string>();
      const names = new Set<string>();
      const signatures = new Set<string>();

      for (const candidate of candidates) {
        expect(candidate.profileId).toBe(profileId);
        expect(ids.has(candidate.id)).toBe(false);
        expect(names.has(candidate.name)).toBe(false);
        ids.add(candidate.id);
        names.add(candidate.name);

        expect(VALID_TEMPLATES.has(candidate.design.template)).toBe(true);
        expect(VALID_PALETTES.has(candidate.design.palette)).toBe(true);
        expect(getCandidateById(candidate.id)).toBe(candidate);

        const sig = JSON.stringify({
          t: candidate.design.template,
          p: candidate.design.palette,
          f: candidate.design.fontScale,
          s: candidate.design.showSoundCues,
          i: candidate.design.showIpa,
        });
        expect(signatures.has(sig)).toBe(false);
        signatures.add(sig);
      }

      // Candidate #1 matches the profile's default card design contract.
      const defaultDesign = normalizeCardDesign(getProfileCardDesign(profileId));
      expect(candidates[0].design).toMatchObject({
        template: defaultDesign.template,
        palette: defaultDesign.palette,
        showSoundCues: defaultDesign.showSoundCues,
        showLetterStamp: defaultDesign.showLetterStamp,
        fontScale: defaultDesign.fontScale,
      });
      expect(findMatchingCandidate(profileId, candidates[0].design)?.id).toBe(
        candidates[0].id
      );
    }
  );

  it("renders every single one of the 60+ age-group candidates cleanly through WordCardCanvas", () => {
    let renderedCount = 0;
    for (const profileId of LEARNING_PROFILE_IDS) {
      const demo = PROFILE_DEMO_CARDS[profileId];
      const candidates = AGE_CARD_CANDIDATES[profileId];
      for (const candidate of candidates) {
        const html = renderToStaticMarkup(
          <WordCardCanvas
            card={demo.card}
            topic={demo.topic}
            accent="US"
            watermarkText="AcornCards"
            cardIndex={candidate.rank - 1}
            totalCards={candidates.length}
            variant="preview"
            design={candidate.design}
          />
        );
        expect(html).toContain(`data-card-template="${candidate.design.template}"`);
        expect(html).toContain(demo.card.word);
        renderedCount += 1;
      }
    }
    expect(renderedCount).toBeGreaterThanOrEqual(60);
  });
});
