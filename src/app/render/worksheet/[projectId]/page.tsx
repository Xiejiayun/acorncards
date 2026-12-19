import { loadProjectSheets, type ProjectSheetRequest } from "../../projectSheets";
import { WorksheetSheets } from "./WorksheetSheets";

export const dynamic = "force-dynamic";

export default async function RenderWorksheetPage(request: ProjectSheetRequest) {
  const { content, renderKey } = await loadProjectSheets(request);
  return <WorksheetSheets {...content} snapshotKey={renderKey("worksheet")} />;
}
