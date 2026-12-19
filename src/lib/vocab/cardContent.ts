import { z } from "zod";

export const CardContentSchema = z.object({
  word: z.string(),
  phoneticUS: z.string(),
  phoneticUK: z.string(),
  phonicsJson: z.string(),
  meaningZh: z.string(),
  partOfSpeech: z.string(),
  exampleEn: z.string(),
  exampleZh: z.string(),
  imagePrompt: z.string(),
  activeImageId: z.string().nullable(),
});

export const SavedDeckSchema = z.array(CardContentSchema.extend({ id: z.string().min(1) }));
