import { z } from "zod";
import { CARD_BACKGROUND_IDS, CARD_PALETTE_IDS, CARD_TEMPLATE_IDS } from "./cardTemplates";

export const CardDesignSchema = z.object({
  template: z.enum(CARD_TEMPLATE_IDS).optional(),
  palette: z.enum(CARD_PALETTE_IDS).optional(),
  background: z.enum(CARD_BACKGROUND_IDS).optional(),
  showSoundCues: z.boolean().optional(),
  showLetterStamp: z.boolean().optional(),
  showIpa: z.boolean().optional(),
  showMeaning: z.boolean().optional(),
  showExample: z.boolean().optional(),
  showWatermark: z.boolean().optional(),
  fontScale: z.enum(["compact", "standard", "large"]).optional(),
});
