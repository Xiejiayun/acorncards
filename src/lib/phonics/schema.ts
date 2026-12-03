import { z } from "zod";

export const PhonicsChunkTypeSchema = z.enum(["vowel", "consonant", "silent"]);
export type PhonicsChunkType = z.infer<typeof PhonicsChunkTypeSchema>;

export const PhonicsChunkSchema = z.object({
  letters: z.string().min(1),
  type: PhonicsChunkTypeSchema,
});
export type PhonicsChunk = z.infer<typeof PhonicsChunkSchema>;

export const PhonicsSyllableSchema = z.object({
  text: z.string().min(1),
  chunks: z.array(PhonicsChunkSchema).min(1),
});
export type PhonicsSyllable = z.infer<typeof PhonicsSyllableSchema>;

export const VocabEntrySchema = z.object({
  word: z.string().trim().min(1),
  phoneticUS: z.string().default(""),
  phoneticUK: z.string().default(""),
  syllables: z.array(PhonicsSyllableSchema).default([]),
  meaningZh: z.string().default(""),
  partOfSpeech: z.string().default("n."),
  exampleEn: z.string().default(""),
  exampleZh: z.string().default(""),
  imagePromptSubject: z.string().default(""),
});
export type VocabEntry = z.infer<typeof VocabEntrySchema>;

export const VocabListResponseSchema = z.object({
  items: z.array(VocabEntrySchema).min(1),
});

function normalizeLettersOnly(input: string): string {
  return input.toLowerCase().replace(/[^a-z]/g, "");
}

/**
 * Validates that concatenating all syllable chunk letters 100% equals the target word
 * (case-insensitive, ignoring spaces/hyphens/apostrophes for multi-word phrases).
 */
export function validatePhonicsMatch(
  word: string,
  syllables: PhonicsSyllable[]
): { valid: boolean; expected: string; actual: string } {
  const expected = normalizeLettersOnly(word);
  const actual = normalizeLettersOnly(
    syllables
      .flatMap((s) => s.chunks.map((c) => c.letters))
      .join("")
  );
  return {
    valid: expected.length > 0 && expected === actual,
    expected,
    actual,
  };
}

export function parsePhonicsJson(raw: string): PhonicsSyllable[] {
  try {
    const parsed = JSON.parse(raw);
    const result = z.array(PhonicsSyllableSchema).safeParse(parsed);
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

const VOWEL_TEAMS = [
  "igh",
  "eau",
  "ee",
  "ea",
  "oo",
  "oa",
  "ai",
  "ay",
  "ou",
  "ow",
  "oi",
  "oy",
  "au",
  "aw",
  "ie",
  "ue",
  "ui",
  "ew",
  "ey",
];

const CONSONANT_DIGRAPHS = [
  "tch",
  "shr",
  "str",
  "spr",
  "spl",
  "scr",
  "thr",
  "sh",
  "ch",
  "th",
  "ph",
  "wh",
  "ck",
  "ng",
  "qu",
  "pl",
  "bl",
  "cl",
  "fl",
  "gl",
  "sl",
  "br",
  "cr",
  "dr",
  "fr",
  "gr",
  "pr",
  "tr",
];

const VOWELS = new Set(["a", "e", "i", "o", "u"]);

function splitSingleWordToChunks(rawWord: string): PhonicsChunk[] {
  const lower = rawWord.toLowerCase();
  const chunks: PhonicsChunk[] = [];
  let i = 0;

  // Detect silent leading k in kn- or w in wr-
  if (lower.startsWith("kn") && lower.length > 2) {
    chunks.push({ letters: rawWord[0], type: "silent" });
    i = 1;
  } else if (lower.startsWith("wr") && lower.length > 2) {
    chunks.push({ letters: rawWord[0], type: "silent" });
    i = 1;
  }

  // Detect trailing silent e (Magic E or -le ending like apple/cake)
  const hasTrailingSilentE =
    lower.length >= 3 &&
    lower.endsWith("e") &&
    !lower.endsWith("ee") &&
    !lower.endsWith("ie") &&
    !lower.endsWith("oe") &&
    !lower.endsWith("ue") &&
    !lower.endsWith("ye") &&
    /[aeiouy]/.test(lower.slice(0, -1));

  const endLimit = hasTrailingSilentE ? lower.length - 1 : lower.length;

  while (i < endLimit) {
    const remaining = lower.slice(i, endLimit);

    // Non-letter characters stay as consonant punctuation chunk if ever passed
    if (!/[a-z]/.test(remaining[0])) {
      chunks.push({ letters: rawWord[i], type: "consonant" });
      i += 1;
      continue;
    }

    const vowelTeam = VOWEL_TEAMS.find((team) => remaining.startsWith(team));
    if (vowelTeam) {
      chunks.push({
        letters: rawWord.slice(i, i + vowelTeam.length),
        type: "vowel",
      });
      i += vowelTeam.length;
      continue;
    }

    if (VOWELS.has(remaining[0]) || (remaining[0] === "y" && i > 0)) {
      chunks.push({ letters: rawWord[i], type: "vowel" });
      i += 1;
      continue;
    }

    // Silent gh after vowel (e.g. night -> n-igh-t handled above; light/high)
    if (remaining.startsWith("gh") && i > 0) {
      chunks.push({ letters: rawWord.slice(i, i + 2), type: "silent" });
      i += 2;
      continue;
    }

    const digraph = CONSONANT_DIGRAPHS.find((d) => remaining.startsWith(d));
    if (digraph) {
      chunks.push({
        letters: rawWord.slice(i, i + digraph.length),
        type: "consonant",
      });
      i += digraph.length;
      continue;
    }

    chunks.push({ letters: rawWord[i], type: "consonant" });
    i += 1;
  }

  if (hasTrailingSilentE) {
    chunks.push({ letters: rawWord[rawWord.length - 1], type: "silent" });
  }

  return chunks;
}

function splitWordToSyllableStrings(word: string): string[] {
  const lower = word.toLowerCase();
  // Short words are almost always single-syllable for preschool phonics
  if (word.length <= 4) {
    return [word];
  }

  // Handle common -le ending like ap-ple, ta-ble, pur-ple
  const leMatch = lower.match(/^([a-z]+?)([bcdfghjklmnpqrstvwxyz]le)$/);
  if (leMatch && leMatch[1].length >= 2 && /[aeiouy]/.test(leMatch[1])) {
    const splitIdx = leMatch[1].length;
    return [word.slice(0, splitIdx), word.slice(splitIdx)];
  }

  // Find vowel nuclei positions to approximate syllable boundaries
  const vowelGroups: Array<{ start: number; end: number }> = [];
  const regex = /[aeiouy]+/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(word)) !== null) {
    // Ignore trailing silent 'e' as a separate syllable nucleus
    const isTrailingE =
      match.index === word.length - 1 &&
      match[0].toLowerCase() === "e" &&
      vowelGroups.length > 0;
    if (!isTrailingE) {
      vowelGroups.push({
        start: match.index,
        end: match.index + match[0].length,
      });
    }
  }

  if (vowelGroups.length <= 1) {
    return [word];
  }

  const parts: string[] = [];
  let cursor = 0;

  for (let idx = 0; idx < vowelGroups.length - 1; idx++) {
    const curr = vowelGroups[idx];
    const next = vowelGroups[idx + 1];
    const betweenLen = next.start - curr.end;

    // Split VCCV -> VC-CV, VCV -> V-CV
    const splitPoint =
      betweenLen >= 2 ? curr.end + Math.floor(betweenLen / 2) : curr.end;

    if (splitPoint > cursor && splitPoint < word.length) {
      parts.push(word.slice(cursor, splitPoint));
      cursor = splitPoint;
    }
  }

  if (cursor < word.length) {
    parts.push(word.slice(cursor));
  }

  return parts.length > 0 ? parts : [word];
}

/**
 * Deterministic rule-based phonics splitter used for custom word lists
 * and as a safe fallback whenever LLM phonics chunks fail 100% letter validation.
 */
export function heuristicPhonicsSplit(word: string): PhonicsSyllable[] {
  const trimmed = word.trim();
  if (!trimmed) return [];

  const tokens = trimmed.split(/[\s-]+/).filter(Boolean);
  const syllables: PhonicsSyllable[] = [];

  for (const token of tokens) {
    const parts = splitWordToSyllableStrings(token);
    const totalParts = parts.length;

    parts.forEach((part, index) => {
      const isLastPart = index === totalParts - 1;
      const chunks = splitSingleWordToChunks(part);

      // Avoid marking 'e' as silent if it's in a non-final syllable (e.g. "be" in "before")
      const adjustedChunks =
        !isLastPart && chunks.length > 0 && chunks[chunks.length - 1].type === "silent"
          ? chunks.map((c, ci) =>
              ci === chunks.length - 1 ? { ...c, type: "vowel" as const } : c
            )
          : chunks;

      syllables.push({
        text: part,
        chunks: adjustedChunks.length > 0 ? adjustedChunks : [{ letters: part, type: "consonant" }],
      });
    });
  }

  return syllables;
}
