import { NextResponse } from "next/server";
import { duplicateProject } from "@/lib/db/createProject";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const project = await duplicateProject(id);
    if (!project) {
      return NextResponse.json({ error: "源项目不存在" }, { status: 404 });
    }
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects/[id]/duplicate error:", error);
    return NextResponse.json({ error: "复制项目失败" }, { status: 500 });
  }
}
