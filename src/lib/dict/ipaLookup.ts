import fs from "node:fs";
import path from "node:path";
import { DICT_DIR } from "@/lib/paths";
import {
  heuristicPhonicsSplit,
  validatePhonicsMatch,
  type PhonicsSyllable,
  type VocabEntry,
} from "@/lib/phonics/schema";

type IpaMap = Record<string, string>;

interface CoreIpaBundle {
  us: IpaMap;
  uk: IpaMap;
}

let cachedCore: CoreIpaBundle | null = null;
let cachedUS: IpaMap | null = null;
let cachedUK: IpaMap | null = null;
const resultCache = new Map<string, IpaLookupResult>();
const MAX_CACHE_ENTRIES = 8192;

function loadCoreDict(): CoreIpaBundle {
  if (cachedCore) return cachedCore;
  const corePath = path.join(DICT_DIR, "core_ipa.json");
  if (fs.existsSync(corePath)) {
    cachedCore = JSON.parse(fs.readFileSync(corePath, "utf8")) as CoreIpaBundle;
    return cachedCore;
  }
  cachedCore = { us: {}, uk: {} };
  return cachedCore;
}

function loadFullDict(locale: "en_US" | "en_UK"): IpaMap {
  const filePath = path.join(DICT_DIR, `${locale}.json`);
  if (!fs.existsSync(filePath)) {
    return {};
  }
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw) as IpaMap;
}

export function getIpaDictionaries(): { enUS: IpaMap; enUK: IpaMap } {
  if (!cachedUS) {
    cachedUS = loadFullDict("en_US");
  }
  if (!cachedUK) {
    cachedUK = loadFullDict("en_UK");
  }
  return { enUS: cachedUS, enUK: cachedUK };
}

export function clearIpaCache(): void {
  cachedCore = null;
  cachedUS = null;
  cachedUK = null;
  resultCache.clear();
}

export function getIpaCacheStats(): {
  coreLoaded: boolean;
  fullLoaded: boolean;
  memoizedEntries: number;
} {
  return {
    coreLoaded: cachedCore !== null,
    fullLoaded: cachedUS !== null || cachedUK !== null,
    memoizedEntries: resultCache.size,
  };
}

export type IpaSource = "ipa-dict" | "composed" | "llm" | "manual";

export interface IpaLookupResult {
  word: string;
  phoneticUS: string;
  phoneticUK: string;
  foundUS: boolean;
  foundUK: boolean;
  ipaVerified: boolean;
  ipaSource: IpaSource;
}

function cleanWordForLookup(word: string): string {
  return word
    .trim()
    .toLowerCase()
    .replace(/^[^a-z]+|[^a-z']+$/g, "");
}

function stripSlashes(ipa: string): string {
  return ipa.trim().replace(/^\/+|\/+$/g, "");
}

function normalizeIpaForCompare(ipa: string): string {
  return stripSlashes(ipa)
    .replace(/[\s.·]+/g, "")
    .replace(/ɡ/g, "g")
    .trim();
}

function lookupLocale(word: string, dict: IpaMap): {
  ipa: string;
  found: boolean;
  composed: boolean;
} {
  const normalized = cleanWordForLookup(word);
  if (!normalized) {
    return { ipa: "", found: false, composed: false };
  }

  if (dict[normalized]) {
    return { ipa: dict[normalized], found: true, composed: false };
  }

  // Handle multi-word phrases or hyphenated words (e.g. "ice cream", "fire truck")
  const tokens = normalized.split(/[\s-]+/).filter(Boolean);
  if (tokens.length > 1) {
    const parts: string[] = [];
    for (const token of tokens) {
      const hit = dict[token];
      if (!hit) {
        return { ipa: "", found: false, composed: false };
      }
      parts.push(stripSlashes(hit));
    }
    return {
      ipa: `/${parts.join(" ")}/`,
      found: true,
      composed: true,
    };
  }

  return { ipa: "", found: false, composed: false };
}

export function lookupIpa(word: string): IpaLookupResult {
  const trimmed = word.trim();
  const cacheKey = trimmed.toLowerCase();
  const cached = resultCache.get(cacheKey);
  if (cached) {
    // True LRU touch: refresh entry recency in O(1).
    resultCache.delete(cacheKey);
    resultCache.set(cacheKey, cached);
    return cached;
  }

  // Tier 1: Ultra-fast 192KB core preschool dictionary (<2ms cold start)
  const core = loadCoreDict();
  let us = lookupLocale(trimmed, core.us);
  let uk = lookupLocale(trimmed, core.uk);

  // Tier 2: Lazily load full 191K ipa-dict only on Tier-1 miss
  if (!us.found || !uk.found) {
    const { enUS, enUK } = getIpaDictionaries();
    if (!us.found) us = lookupLocale(trimmed, enUS);
    if (!uk.found) uk = lookupLocale(trimmed, enUK);
  }

  const foundAny = us.found || uk.found;
  const isComposed = us.composed || uk.composed;

  let ipaSource: IpaSource = "llm";
  if (foundAny) {
    ipaSource = isComposed ? "composed" : "ipa-dict";
  }

  const result: IpaLookupResult = {
    word: trimmed,
    phoneticUS: us.ipa || uk.ipa,
    phoneticUK: uk.ipa || us.ipa,
    foundUS: us.found,
    foundUK: uk.found,
    ipaVerified: us.found && uk.found && !isComposed,
    ipaSource,
  };

  if (resultCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = resultCache.keys().next().value;
    if (oldestKey !== undefined) {
      resultCache.delete(oldestKey);
    }
  }
  resultCache.set(cacheKey, result);
  return result;
}

export function lookupIpaBatch(words: string[]): IpaLookupResult[] {
  return words.map((w) => lookupIpa(w));
}

export interface VerifiedVocabEntry extends VocabEntry {
  ipaVerified: boolean;
  ipaSource: IpaSource;
  phonicsValid: boolean;
  phonicsAutoFixed: boolean;
  llmPhoneticUS?: string;
  llmPhoneticUK?: string;
  hasMismatchUS: boolean;
  hasMismatchUK: boolean;
}

/**
 * Enforces authoritative IPA dual verification and 100% phonics letter consistency
 * on a vocabulary entry returned by an LLM or custom list parser.
 */
export function verifyVocabEntry(entry: VocabEntry): VerifiedVocabEntry {
  const lookup = lookupIpa(entry.word);

  const llmUS = entry.phoneticUS.trim();
  const llmUK = entry.phoneticUK.trim();

  const hasMismatchUS =
    lookup.foundUS &&
    llmUS.length > 0 &&
    normalizeIpaForCompare(llmUS) !== normalizeIpaForCompare(lookup.phoneticUS);

  const hasMismatchUK =
    lookup.foundUK &&
    llmUK.length > 0 &&
    normalizeIpaForCompare(llmUK) !== normalizeIpaForCompare(lookup.phoneticUK);

  const finalUS = lookup.foundUS ? lookup.phoneticUS : llmUS || lookup.phoneticUS;
  const finalUK = lookup.foundUK ? lookup.phoneticUK : llmUK || lookup.phoneticUK;

  // Enforce 100% phonics letter match
  let syllables: PhonicsSyllable[] = entry.syllables;
  let phonicsAutoFixed = false;
  const check = validatePhonicsMatch(entry.word, syllables);

  if (!check.valid) {
    syllables = heuristicPhonicsSplit(entry.word);
    phonicsAutoFixed = true;
  }

  const finalPhonicsCheck = validatePhonicsMatch(entry.word, syllables);

  return {
    ...entry,
    word: entry.word.trim(),
    phoneticUS: finalUS,
    phoneticUK: finalUK,
    syllables,
    ipaVerified: lookup.ipaVerified,
    ipaSource: lookup.foundUS || lookup.foundUK ? lookup.ipaSource : "llm",
    phonicsValid: finalPhonicsCheck.valid,
    phonicsAutoFixed,
    llmPhoneticUS: hasMismatchUS ? llmUS : undefined,
    llmPhoneticUK: hasMismatchUK ? llmUK : undefined,
    hasMismatchUS,
    hasMismatchUK,
  };
}
