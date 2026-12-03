import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import {
  exportProjectA4Pdf,
  exportProjectXhsPngs,
} from "@/lib/export/playwrightExporter";

const ExportRequestSchema = z.object({
  format: z.enum(["xhs_png", "a4_pdf"]),
  pdfMode: z.enum(["single", "duplex"]).default("single"),
  template: z.enum(["storybook", "botanical", "meadow"]).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const jobs = await prisma.exportJob.findMany({
    where: { projectId: id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return NextResponse.json({ jobs });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = ExportRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "导出参数无效" },
        { status: 400 }
      );
    }

    const origin = new URL(request.url).origin;

    const result =
      parsed.data.format === "xhs_png"
        ? await exportProjectXhsPngs({
            projectId: id,
            baseUrl: origin,
            template: parsed.data.template,
          })
        : await exportProjectA4Pdf({
            projectId: id,
            baseUrl: origin,
            mode: parsed.data.pdfMode,
            template: parsed.data.template,
          });

    return NextResponse.json({ result });
  } catch (error) {
    console.error("POST /api/projects/[id]/export error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "导出失败",
      },
      { status: 500 }
    );
  }
}
