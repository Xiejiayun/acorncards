import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { AcornIcon } from "@/components/cards/AcornEmblem";
import {
  WordCardCanvas,
  type WordCardData,
} from "@/components/cards/WordCardCanvas";
import {
  chunkCardsForA4,
  mapCardRecordToCanvasData,
  mirrorGridForDuplexBack,
} from "@/lib/export/cardMapper";
import { getProjectDesignConfig } from "@/lib/ai/settings";
import { parseDesignFromSearchParams } from "@/lib/theme/cardTemplates";

export const dynamic = "force-dynamic";

function CropMarks() {
  return (
    <>
      <span className="pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 border-t border-l border-[#9E948B]" />
      <span className="pointer-events-none absolute top-0 right-0 h-2.5 w-2.5 border-t border-r border-[#9E948B]" />
      <span className="pointer-events-none absolute bottom-0 left-0 h-2.5 w-2.5 border-b border-l border-[#9E948B]" />
      <span className="pointer-events-none absolute right-0 bottom-0 h-2.5 w-2.5 border-r border-b border-[#9E948B]" />
    </>
  );
}

interface IndexedCard {
  data: WordCardData;
  index: number;
}

export default async function RenderPdfProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { projectId } = await params;
  const query = await searchParams;
  const isDuplex = query.mode === "duplex";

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

  const accent = project.accent === "UK" ? "UK" : "US";
  const indexedCards: IndexedCard[] = project.cards.map((card, index) => ({
    data: mapCardRecordToCanvasData(card),
    index,
  }));

  const pages = chunkCardsForA4(indexedCards);

  const renderSheets: Array<{
    key: string;
    label: string;
    face: "full" | "front" | "back";
    slots: Array<IndexedCard | null>;
  }> = [];

  pages.forEach((slots, pageIdx) => {
    if (isDuplex) {
      renderSheets.push({
        key: `p-${pageIdx}-front`,
        label: `第 ${pageIdx + 1} 组 · 正面（纯图猜词）`,
        face: "front",
        slots,
      });
      renderSheets.push({
        key: `p-${pageIdx}-back`,
        label: `第 ${pageIdx + 1} 组 · 背面（自然拼读与例句，已自动镜像对齐）`,
        face: "back",
        slots: mirrorGridForDuplexBack(slots),
      });
    } else {
      renderSheets.push({
        key: `p-${pageIdx}-single`,
        label: `第 ${pageIdx + 1} / ${pages.length} 页 · A4 四宫格闪卡`,
        face: "full",
        slots,
      });
    }
  });

  return (
    <div id="pdf-sheets-root" className="bg-white">
      {renderSheets.map((sheet, sheetIdx) => (
        <section
          key={sheet.key}
          style={{
            width: "210mm",
            height: "297mm",
            padding: "10mm 10mm 9mm 10mm",
            pageBreakAfter:
              sheetIdx < renderSheets.length - 1 ? "always" : "auto",
            breakAfter:
              sheetIdx < renderSheets.length - 1 ? "page" : "auto",
          }}
          className="relative mx-auto flex flex-col justify-between bg-white"
        >
          {/* Forest green print header */}
          <header className="mb-[4mm] flex items-center justify-between border-b border-[#EDE3D4] pb-[2.5mm] text-[10px] text-[#6B4E3D]">
            <div className="flex items-center gap-1.5 font-semibold">
              <AcornIcon className="h-4 w-4" />
              <span>{project.title}</span>
              <span className="rounded-full bg-[#EAF2E8] px-2 py-0.5 text-[9px] text-[#6A8E62]">
                {project.topic}
              </span>
            </div>
            <div className="text-[9px] text-[#9E948B]">{sheet.label}</div>
          </header>

          {/* 2x2 A6 flashcard cut grid */}
          <div
            className="grid flex-1 grid-cols-2 grid-rows-2 gap-[4mm]"
            style={{ minHeight: 0 }}
          >
            {sheet.slots.map((slot, slotIdx) => (
              <div
                key={`${sheet.key}-slot-${slotIdx}`}
                className="relative overflow-hidden border border-dashed border-[#9E948B]/70"
              >
                <CropMarks />
                {slot ? (
                  <WordCardCanvas
                    card={slot.data}
                    topic={project.topic}
                    accent={accent}
                    watermarkText={project.watermarkText}
                    cardIndex={slot.index}
                    totalCards={indexedCards.length}
                    variant="pdf"
                    face={sheet.face}
                    design={effectiveDesign}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#FDF8F0]/40 text-[10px] text-[#9E948B]">
                    {project.watermarkText}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Print footer */}
          <footer className="mt-[3mm] flex items-center justify-between text-[9px] text-[#9E948B]">
            <span>沿浅灰虚线裁切即可得到标准 A6 英语启蒙闪卡 · 建议 250g–300g 铜版纸/哑粉纸打印</span>
            <span>{project.watermarkText}</span>
          </footer>
        </section>
      ))}
    </div>
  );
}
