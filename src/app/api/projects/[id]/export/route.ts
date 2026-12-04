import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import {
  exportProjectA4Pdf,
  exportProjectCoverAndTail,
  exportProjectFullBundleZip,
  exportProjectWorksheetPdf,
  exportProjectXhsPngs,
} from "@/lib/export/playwrightExporter";
import { getProjectDesignConfig } from "@/lib/ai/settings";
import {
  designConfigToQueryString,
  normalizeCardDesign,
} from "@/lib/theme/cardTemplates";

const ExportRequestSchema = z.object({
  format: z.enum([
    "xhs_png",
    "a4_pdf",
    "cover_png",
    "worksheet_pdf",
    "bundle_zip",
  ]),
  pdfMode: z.enum(["single", "duplex"]).default("single"),
  template: z.string().optional(),
  design: z.record(z.unknown()).optional(),
  force: z.boolean().optional(),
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
    const savedDesign = await getProjectDesignConfig(id);
    const effectiveDesign = normalizeCardDesign({
      ...savedDesign,
      ...(parsed.data.design as Record<string, unknown> | undefined),
      template: (parsed.data.template as typeof savedDesign.template) ?? savedDesign.template,
    });
    const designQuery = designConfigToQueryString(effectiveDesign);

    let result;
    switch (parsed.data.format) {
      case "xhs_png":
        result = await exportProjectXhsPngs({
          projectId: id,
          baseUrl: origin,
          template: effectiveDesign.template,
          designQuery,
          force: parsed.data.force,
        });
        break;
      case "cover_png":
        result = await exportProjectCoverAndTail({
          projectId: id,
          baseUrl: origin,
          designQuery,
          force: parsed.data.force,
        });
        break;
      case "worksheet_pdf":
        result = await exportProjectWorksheetPdf({
          projectId: id,
          baseUrl: origin,
          designQuery,
          force: parsed.data.force,
        });
        break;
      case "bundle_zip":
        result = await exportProjectFullBundleZip({
          projectId: id,
          baseUrl: origin,
          template: effectiveDesign.template,
          designQuery,
        });
        break;
      case "a4_pdf":
      default:
        result = await exportProjectA4Pdf({
          projectId: id,
          baseUrl: origin,
          mode: parsed.data.pdfMode,
          template: effectiveDesign.template,
          designQuery,
          force: parsed.data.force,
        });
        break;
    }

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
