import fs from "node:fs";
import path from "node:path";
import { DICT_DIR } from "../src/lib/paths";

function parseIpaTsv(content: string): Record<string, string> {
  const dict: Record<string, string> = {};
  const lines = content.split(/\r?\n/);

  for (const line of lines) {
    if (!line || !line.includes("\t")) continue;
    const [rawWord, rawPronunciations] = line.split("\t");
    const word = rawWord?.trim().toLowerCase();
    const pron = rawPronunciations?.trim();
    if (!word || !pron) continue;

    // Keep the first (most common) pronunciation as primary if multiple comma-separated values exist
    const primary = pron.split(",")[0]?.trim();
    if (primary && !dict[word]) {
      dict[word] = primary;
    }
  }

  return dict;
}

function buildDict(locale: "en_US" | "en_UK") {
  const txtPath = path.join(DICT_DIR, `${locale}.txt`);
  const jsonPath = path.join(DICT_DIR, `${locale}.json`);

  if (!fs.existsSync(txtPath)) {
    throw new Error(`Source file not found: ${txtPath}`);
  }

  const raw = fs.readFileSync(txtPath, "utf8");
  const dict = parseIpaTsv(raw);
  const count = Object.keys(dict).length;

  fs.writeFileSync(jsonPath, JSON.stringify(dict), "utf8");
  console.log(`Built ${jsonPath} with ${count} entries.`);
}

buildDict("en_US");
buildDict("en_UK");
