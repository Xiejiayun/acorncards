import { z } from "zod";
import { CardContentSchema } from "@/lib/vocab/cardContent";

export const GenerationSourceSchema = CardContentSchema.pick({ word: true, imagePrompt: true, activeImageId: true });
export const ImageSelectionSchema = GenerationSourceSchema.omit({ imagePrompt: true });
export const GenerationTargetsSchema = z.array(GenerationSourceSchema.extend({ id: z.string().min(1) }));

export type GenerationSource = z.infer<typeof GenerationSourceSchema>;
export type GenerationTargets = z.infer<typeof GenerationTargetsSchema>;

export function selectImageTargets<Card extends { id: string; activeImageId: string | null }>(
  cards: Card[],
  options: { cardIds?: string[]; onlyMissing?: boolean }
) {
  if (options.cardIds?.length) {
    const ids = new Set(options.cardIds);
    return cards.filter((card) => ids.has(card.id));
  }
  return options.onlyMissing ? cards.filter((card) => !card.activeImageId) : cards;
}
