/** 호환용 재수출 — 실제 정의는 src/data/samples/presets.ts */
import { TEAM_PROJECT_PRESET } from "./samples/presets";

export { PRESETS, TEAM_PROJECT_PRESET, STUDY_PRESET, CLUB_PRESET, findPreset } from "./samples/presets";
export type { Preset } from "./samples/presets";

export function buildTeamProjectFallback(baseDate: string, rangeDays = 7) {
  return TEAM_PROJECT_PRESET.buildFallback(baseDate, rangeDays);
}
