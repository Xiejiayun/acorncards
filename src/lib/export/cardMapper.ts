import { parsePhonicsJson } from "@/lib/phonics/schema";
import type { WordCardData } from "@/components/cards/WordCardCanvas";

function toAssetUrl(relativePath: string): string {
  return `/api/assets/${relativePath.replace(/^\/+/, "")}`;
}

export interface CardRecordLike {
  id: string;
  word: string;
  phoneticUS: string;
  phoneticUK: string;
  ipaVerified: boolean;
  phonicsJson: string;
  meaningZh: string;
  partOfSpeech: string;
  exampleEn: string;
  exampleZh: string;
  activeImageId: string | null;
  images: Array<{ id: string; filePath: string }>;
}

export function mapCardRecordToCanvasData(card: CardRecordLike): WordCardData {
  const activeImg =
    card.images.find((img) => img.id === card.activeImageId) ?? card.images[0];

  return {
    id: card.id,
    word: card.word,
    phoneticUS: card.phoneticUS,
    phoneticUK: card.phoneticUK,
    ipaVerified: card.ipaVerified,
    syllables: parsePhonicsJson(card.phonicsJson),
    meaningZh: card.meaningZh,
    partOfSpeech: card.partOfSpeech,
    exampleEn: card.exampleEn,
    exampleZh: card.exampleZh,
    imageUrl: activeImg ? toAssetUrl(activeImg.filePath) : null,
  };
}

/**
 * Splits cards into groups of 4 for A4 2x2 flashcard sheets.
 */
export function chunkCardsForA4<T>(cards: T[]): Array<Array<T | null>> {
  const pages: Array<Array<T | null>> = [];
  for (let i = 0; i < cards.length; i += 4) {
    const slice: Array<T | null> = cards.slice(i, i + 4);
    while (slice.length < 4) {
      slice.push(null);
    }
    pages.push(slice);
  }
  return pages;
}

/**
 * Mirrors each 2-column row [left, right] -> [right, left] so duplex printing
 * aligns the front illustration with the matching back text when cut.
 */
export function mirrorGridForDuplexBack<T>(
  slots: Array<T | null>
): Array<T | null> {
  const [tl = null, tr = null, bl = null, br = null] = slots;
  return [tr, tl, br, bl];
}
