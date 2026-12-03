import { NextResponse } from "next/server";
import { z } from "zod";
import { lookupIpa } from "@/lib/dict/ipaLookup";
import {
  heuristicPhonicsSplit,
  PhonicsSyllableSchema,
  validatePhonicsMatch,
} from "@/lib/phonics/schema";

const LookupSchema = z.object({
  word: z.string().trim().min(1),
  syllables: z.array(PhonicsSyllableSchema).optional(),
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = LookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "请输入有效单词" }, { status: 400 });
  }

  const lookup = lookupIpa(parsed.data.word);
  const syllables =
    parsed.data.syllables ?? heuristicPhonicsSplit(parsed.data.word);
  const phonicsCheck = validatePhonicsMatch(parsed.data.word, syllables);

  return NextResponse.json({
    lookup,
    syllables,
    phonicsCheck,
  });
}
