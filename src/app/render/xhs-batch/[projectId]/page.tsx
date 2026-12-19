import { loadProjectSheets, type ProjectSheetRequest } from "../../projectSheets";
import { XhsBatch } from "../../XhsCards";

export const dynamic = "force-dynamic";

export default async function RenderXhsBatchPage(request: ProjectSheetRequest) {
  const { content, renderKey } = await loadProjectSheets(request);
  return <XhsBatch {...content} snapshotKey={renderKey("xhs-batch")} />;
}
