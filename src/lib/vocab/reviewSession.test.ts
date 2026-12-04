import { describe, expect, it } from "vitest";
import { createReviewSession, rateReviewCard, repeatMissedCards } from "./reviewSession";

describe("self-assessed review rounds", () => {
  it("revisits only missed cards and keeps mastered progress across rounds", () => {
    let session = createReviewSession(["a", "b", "c"]);
    session = rateReviewCard(session, true);
    session = rateReviewCard(session, false);
    session = rateReviewCard(session, true);
    expect(session.mastered).toEqual(["a", "c"]);
    expect(session.missed).toEqual(["b"]);
    session = repeatMissedCards(session);
    expect(session.queue).toEqual(["b"]);
    expect(session.position).toBe(0);
    expect(session.round).toBe(2);
    session = rateReviewCard(session, true);
    expect(new Set(session.mastered)).toEqual(new Set(["a", "b", "c"]));
    expect(session.missed).toEqual([]);
  });

  it("does not skip an unfinished round or advance an empty/completed queue", () => {
    const empty = createReviewSession([]);
    expect(rateReviewCard(empty, true)).toBe(empty);
    expect(repeatMissedCards(empty)).toBe(empty);
    const incomplete = rateReviewCard(createReviewSession(["a", "b"]), false);
    expect(repeatMissedCards(incomplete)).toBe(incomplete);
    const complete = rateReviewCard(incomplete, true);
    expect(rateReviewCard(complete, true)).toBe(complete);
  });

  it("never inflates progress for duplicate card IDs", () => {
    let session = createReviewSession(["a", "a"]);
    expect(session.queue).toEqual(["a"]);
    session = rateReviewCard(session, false);
    session = repeatMissedCards(session);
    session = rateReviewCard(session, false);
    session = repeatMissedCards(session);
    session = rateReviewCard(session, true);
    expect(session.mastered).toEqual(["a"]);
  });
});
