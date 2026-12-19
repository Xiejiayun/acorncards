import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import {
  ExportConflictError,
  exportProjectA4Pdf,
  exportProjectCoverAndTail,
  exportProjectFullBundleZip,
  exportProjectWorksheetPdf,
  exportProjectXhsPngs,
} from "@/lib/export/playwrightExporter";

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

    const options = {
      projectId: id,
      baseUrl: new URL(request.url).origin,
      template: parsed.data.template,
      design: parsed.data.design,
      force: parsed.data.force,
    };

    let result;
    switch (parsed.data.format) {
      case "xhs_png":
        result = await exportProjectXhsPngs(options);
        break;
      case "cover_png":
        result = await exportProjectCoverAndTail(options);
        break;
      case "worksheet_pdf":
        result = await exportProjectWorksheetPdf(options);
        break;
      case "bundle_zip":
        result = await exportProjectFullBundleZip(options);
        break;
      case "a4_pdf":
      default:
        result = await exportProjectA4Pdf({ ...options, mode: parsed.data.pdfMode });
        break;
    }

    return NextResponse.json({ result });
  } catch (error) {
    if (error instanceof ExportConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("POST /api/projects/[id]/export error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "导出失败",
      },
      { status: 500 }
    );
  }
}
