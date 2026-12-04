import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { AcornIcon } from "@/components/cards/AcornEmblem";
import { PhonicsWord } from "@/components/cards/PhonicsWord";
import { mapCardRecordToCanvasData } from "@/lib/export/cardMapper";
import { getProjectDesignConfig } from "@/lib/ai/settings";
import {
  getCardPalette,
  parseDesignFromSearchParams,
} from "@/lib/theme/cardTemplates";

export const dynamic = "force-dynamic";

function deterministicShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (i * 7 + 3) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * A4 Printable Phonics Tracing & Picture-Matching Practice Worksheet
 * Page 1+: Look, Read & Trace (4-line English handwriting guide)
 * Final Page: Draw a Line to Match (picture-to-word crayon activity)
 */
export default async function RenderWorksheetPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { projectId } = await params;
  const query = await searchParams;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      cards: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: {
          images: { orderBy: { createdAt: "desc" } },
        },
      },
    },
  });

  if (!project) {
    notFound();
  }

  const savedDesign = await getProjectDesignConfig(
    project.id,
    project.cardTemplate
  );
  const effectiveDesign = parseDesignFromSearchParams(query, savedDesign);
  const palette = getCardPalette(effectiveDesign.palette);
  const accent = project.accent === "UK" ? "UK" : "US";
  const mappedCards = project.cards.map(mapCardRecordToCanvasData);

  // 6 tracing rows per A4 sheet
  const tracingPages: Array<typeof mappedCards> = [];
  for (let i = 0; i < mappedCards.length; i += 6) {
    tracingPages.push(mappedCards.slice(i, i + 6));
  }

  // Up to 6 pairs on the matching activity sheet
  const matchItems = mappedCards.slice(0, 6);
  const shuffledWords = deterministicShuffle(matchItems);

  return (
    <div id="worksheet-root" className="bg-white text-[#3A2F28]">
      {/* PART 1: TRACING SHEETS */}
      {tracingPages.map((pageCards, pageIdx) => (
        <section
          key={`trace-p-${pageIdx}`}
          style={{
            width: "210mm",
            height: "297mm",
            padding: "11mm 12mm",
            pageBreakAfter: "always",
            breakAfter: "page",
          }}
          className="mx-auto flex flex-col justify-between bg-white"
        >
          {/* Header */}
          <header
            style={{ borderColor: palette.border }}
            className="flex items-center justify-between border-b-2 pb-3"
          >
            <div className="flex items-center gap-2.5">
              <AcornIcon className="h-7 w-7" />
              <div>
                <h1
                  style={{ color: palette.primary }}
                  className="text-[16px] font-extrabold"
                >
                  {project.title} · 自然拼读描红练习纸
                </h1>
                <p className="font-phonics text-[10px] text-[#8A7D72]">
                  Look, say the sounds, and trace each word neatly! （看图跟读并沿虚线描红）
                </p>
              </div>
            </div>
            <div className="text-right text-[10px] text-[#6B4E3D]">
              <div>Name 姓名：____________</div>
              <div className="mt-1">Date 日期：____________</div>
            </div>
          </header>

          {/* Tracing Rows */}
          <div className="my-3 flex flex-1 flex-col justify-between gap-2.5">
            {pageCards.map((card) => {
              const ipa =
                accent === "UK"
                  ? card.phoneticUK || card.phoneticUS
                  : card.phoneticUS || card.phoneticUK;
              return (
                <div
                  key={`trace-${card.id}`}
                  style={{
                    borderColor: palette.border,
                    backgroundColor: "#FFFDF9",
                  }}
                  className="flex items-center gap-3 rounded-2xl border px-3 py-2"
                >
                  {/* Thumbnail */}
                  <div className="flex h-[28mm] w-[28mm] shrink-0 items-center justify-center rounded-xl bg-[#FAF3E2] p-1">
                    {card.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={card.imageUrl}
                        alt={card.word}
                        className="max-h-full max-w-full object-contain"
                        style={{ mixBlendMode: "multiply" }}
                      />
                    ) : (
                      <AcornIcon className="h-8 w-8 opacity-60" />
                    )}
                  </div>

                  {/* Phonics Reference */}
                  <div className="w-[42mm] shrink-0 text-center">
                    <PhonicsWord
                      word={card.word}
                      syllables={card.syllables}
                      size="pdf"
                      showSoundCues
                      vowelColor={palette.vowel}
                      consonantColor={palette.ink}
                      silentColor={palette.muted}
                    />
                    <div className="mt-1 flex items-center justify-center gap-1.5 text-[10px]">
                      {ipa && (
                        <span className="font-ipa text-[#6B4E3D]">{ipa}</span>
                      )}
                      {card.meaningZh && (
                        <span className="font-bold text-[#3A2F28]">
                          {card.meaningZh}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Authentic 4-Line Handwriting Tracing Guide */}
                  <div className="relative flex flex-1 flex-col justify-center py-1">
                    <div className="relative flex h-[22mm] items-center justify-around px-2">
                      {/* 4 horizontal ruling lines */}
                      <span className="pointer-events-none absolute inset-x-0 top-[2mm] border-t border-[#8AA6C1]/60" />
                      <span className="pointer-events-none absolute inset-x-0 top-[9mm] border-t border-dashed border-[#8AA6C1]/70" />
                      <span className="pointer-events-none absolute inset-x-0 top-[16mm] border-t border-[#D95D4B]/70" />
                      <span className="pointer-events-none absolute inset-x-0 top-[21mm] border-t border-[#8AA6C1]/45" />

                      {[0, 1, 2].map((rep) => (
                        <span
                          key={rep}
                          style={{
                            color: rep === 0 ? "#B8ADA2" : "#D8CFC6",
                          }}
                          className="font-phonics relative z-10 text-[22px] font-semibold tracking-wider"
                        >
                          {card.word}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <footer className="flex items-center justify-between border-t border-[#EDE3D4] pt-2 text-[9px] text-[#9E948B]">
            <span>
              第 {pageIdx + 1} / {tracingPages.length + 1} 页 · 四线三格自然拼读描红
            </span>
            <span>{project.watermarkText}</span>
          </footer>
        </section>
      ))}

      {/* PART 2: PICTURE-TO-WORD MATCHING GAME SHEET */}
      <section
        style={{
          width: "210mm",
          height: "297mm",
          padding: "11mm 12mm",
        }}
        className="mx-auto flex flex-col justify-between bg-white"
      >
        <header
          style={{ borderColor: palette.border }}
          className="flex items-center justify-between border-b-2 pb-3"
        >
          <div className="flex items-center gap-2.5">
            <AcornIcon className="h-7 w-7" />
            <div>
              <h1
                style={{ color: palette.primary }}
                className="text-[16px] font-extrabold"
              >
                {project.title} · 趣味图文连线挑战
              </h1>
              <p className="font-phonics text-[10px] text-[#8A7D72]">
                Draw a line from each picture to its matching English word! （用彩笔把插画和对应的英文单词连起来）
              </p>
            </div>
          </div>
          <div
            style={{
              backgroundColor: palette.secondarySoft,
              color: palette.secondary,
            }}
            className="rounded-full px-3 py-1 text-[10px] font-bold"
          >
            完成奖励：🌰🌰🌰
          </div>
        </header>

        <div className="my-4 grid flex-1 grid-cols-12 items-center gap-4">
          {/* Left Column: Pictures */}
          <div className="col-span-5 flex h-full flex-col justify-between py-2">
            {matchItems.map((card) => (
              <div
                key={`left-${card.id}`}
                style={{ borderColor: palette.border }}
                className="flex items-center justify-between rounded-2xl border bg-[#FFFDF9] p-2.5"
              >
                <div className="flex h-[28mm] w-[36mm] items-center justify-center rounded-xl bg-[#FAF3E2] p-1">
                  {card.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={card.imageUrl}
                      alt={card.word}
                      className="max-h-full max-w-full object-contain"
                      style={{ mixBlendMode: "multiply" }}
                    />
                  ) : (
                    <AcornIcon className="h-8 w-8 opacity-60" />
                  )}
                </div>
                <span
                  style={{ borderColor: palette.primary }}
                  className="mr-1 h-4 w-4 rounded-full border-2 bg-white"
                />
              </div>
            ))}
          </div>

          {/* Middle Blank Drawing Space */}
          <div className="col-span-2 flex h-full items-center justify-center">
            <span className="text-center text-[10px] tracking-widest text-[#C4B8AC]">
              画线区
            </span>
          </div>

          {/* Right Column: Shuffled Words */}
          <div className="col-span-5 flex h-full flex-col justify-between py-2">
            {shuffledWords.map((card) => (
              <div
                key={`right-${card.id}`}
                style={{ borderColor: palette.border }}
                className="flex h-[33mm] items-center gap-4 rounded-2xl border bg-[#FFFDF9] px-4"
              >
                <span
                  style={{ borderColor: palette.vowel }}
                  className="h-4 w-4 shrink-0 rounded-full border-2 bg-white"
                />
                <div className="flex-1 text-center">
                  <PhonicsWord
                    word={card.word}
                    syllables={card.syllables}
                    size="pdf"
                    showSoundCues
                    vowelColor={palette.vowel}
                    consonantColor={palette.ink}
                    silentColor={palette.muted}
                  />
                  {card.meaningZh && (
                    <p className="mt-1 text-[11px] font-medium text-[#8A7D72]">
                      {card.meaningZh}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <footer className="flex items-center justify-between border-t border-[#EDE3D4] pt-2 text-[9px] text-[#9E948B]">
          <span>
            第 {tracingPages.length + 1} / {tracingPages.length + 1} 页 · 亲子趣味图文连线游戏
          </span>
          <span>{project.watermarkText}</span>
        </footer>
      </section>
    </div>
  );
}
