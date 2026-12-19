import { loadProjectSheets, type ProjectSheetRequest } from "../../projectSheets";
import { PdfSheets } from "./PdfSheets";

export const dynamic = "force-dynamic";

export default async function RenderPdfProjectPage(request: ProjectSheetRequest) {
  const { content, isDuplex, renderKey } = await loadProjectSheets(request);
  const snapshotKey = renderKey(isDuplex ? "pdf-duplex" : "pdf-single");
  return <PdfSheets {...content} isDuplex={isDuplex} snapshotKey={snapshotKey} />;
}
