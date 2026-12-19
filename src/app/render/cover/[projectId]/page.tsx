import { selectCoverCards } from "@/components/cards/CoverCardCanvas";
import { getLearningProfile } from "@/lib/vocab/learningProfiles";
import { loadProjectSheets, type ProjectSheetRequest } from "../../projectSheets";
import { CoverSheets } from "./CoverSheets";

export const dynamic = "force-dynamic";

export default async function RenderCoverPage(request: ProjectSheetRequest) {
  const { content, learningProfile, renderKey } = await loadProjectSheets(request);
  return (
    <CoverSheets
      {...content.project}
      cards={selectCoverCards(content.cards)}
      totalCards={content.cards.length}
      ageTag={getLearningProfile(learningProfile).name}
      design={content.design}
      snapshotKey={renderKey("cover")}
    />
  );
}
