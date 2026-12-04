import fs from "node:fs";
import path from "node:path";
import { DICT_DIR } from "../src/lib/paths";
import { STARTER_PACKS } from "../src/lib/vocab/starterPacks";

/**
 * Generates a compact Tier-1 high-frequency preschool & elementary IPA dictionary
 * (`data/dict/core_ipa.json`) so 99% of early-childhood lookups finish in <2ms
 * without blocking to parse the full 5.5MB 191K-entry dictionary.
 */
function buildCoreIpaDict() {
  const enUsPath = path.join(DICT_DIR, "en_US.json");
  const enUkPath = path.join(DICT_DIR, "en_UK.json");

  const enUS = JSON.parse(fs.readFileSync(enUsPath, "utf8")) as Record<
    string,
    string
  >;
  const enUK = JSON.parse(fs.readFileSync(enUkPath, "utf8")) as Record<
    string,
    string
  >;

  const coreUS: Record<string, string> = {};
  const coreUK: Record<string, string> = {};

  const priorityWords = new Set<string>();

  // 1. All words & tokens from curated starter packs
  for (const pack of STARTER_PACKS) {
    for (const item of pack.items) {
      priorityWords.add(item.word.toLowerCase());
      for (const token of item.word.toLowerCase().split(/[\s-]+/)) {
        if (token) priorityWords.add(token);
      }
      for (const exToken of item.exampleEn
        .toLowerCase()
        .replace(/[^a-z\s]/g, " ")
        .split(/\s+/)) {
        if (exToken) priorityWords.add(exToken);
      }
    }
  }

  // 2. Include short common English words present in BOTH en_US and en_UK (3-7 chars, pure alpha)
  // This gives ultra-fast Tier-1 hits for almost every preschool / primary vocabulary word.
  const sharedWords = Object.keys(enUK).filter(
    (w) =>
      w in enUS &&
      /^[a-z]{1,8}$/.test(w) &&
      !w.endsWith("ing") &&
      !w.endsWith("ed") &&
      !w.endsWith("ness")
  );

  for (const w of priorityWords) {
    if (enUS[w]) coreUS[w] = enUS[w];
    if (enUK[w]) coreUK[w] = enUK[w];
  }

  // Add up to 4,500 short common shared words for broad instant Tier-1 coverage
  let added = 0;
  for (const w of sharedWords) {
    if (w in coreUS) continue;
    if (w.length <= 6 || added < 4500) {
      coreUS[w] = enUS[w];
      coreUK[w] = enUK[w];
      added += 1;
    }
    if (added >= 4500) break;
  }

  const outPath = path.join(DICT_DIR, "core_ipa.json");
  const payload = JSON.stringify({ us: coreUS, uk: coreUK });
  fs.writeFileSync(outPath, payload, "utf8");
  console.log(
    `Built ${outPath}: ${Object.keys(coreUS).length} US / ${Object.keys(coreUK).length} UK entries (${Math.round(payload.length / 1024)} KB)`
  );
}

buildCoreIpaDict();
