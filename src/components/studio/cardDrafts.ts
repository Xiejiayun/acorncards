import type { WorkbenchCard } from "./ProjectWorkbench";

export type CardDraft = Partial<Pick<WorkbenchCard,
  | "word" | "phoneticUS" | "phoneticUK" | "phonicsJson"
  | "meaningZh" | "partOfSpeech" | "exampleEn" | "exampleZh" | "imagePrompt"
>>;

export type CardDrafts = Record<string, CardDraft>;

export function acknowledgeDraft(
  drafts: CardDrafts,
  cardId: string,
  submitted: CardDraft
): CardDrafts {
  if (!drafts[cardId]) return drafts;
  const next = { ...drafts };
  const remaining = { ...drafts[cardId] };
  for (const field of Object.keys(submitted) as (keyof CardDraft)[]) {
    if (remaining[field] === submitted[field]) delete remaining[field];
  }
  if (Object.keys(remaining).length) next[cardId] = remaining;
  else delete next[cardId];
  return next;
}

export function mergeArtwork(cards: WorkbenchCard[], updates: WorkbenchCard[], includePrompt = false) {
  const byId = new Map(updates.map((card) => [card.id, card]));
  return cards.map((card) => {
    const update = byId.get(card.id);
    if (!update) return card;
    return {
      ...card,
      images: update.images,
      activeImageId: update.activeImageId,
      status: update.status,
      imagePrompt: includePrompt ? update.imagePrompt : card.imagePrompt,
    };
  });
}
