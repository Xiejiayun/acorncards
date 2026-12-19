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

export { chunkCardsForA4, mirrorGridForDuplexBack } from "./printGrid";
