import { describe, expect, it } from "vitest";
import { computeSchedule } from "@/lib/analyzer";
import { CLUB_PRESET, PRESETS, STUDY_PRESET, TEAM_PROJECT_PRESET, findPreset } from "@/data/samples/presets";

const BASE = "2026-12-05"; // 토 → 다음 주 월 12/07

describe("프리셋 폴백 + 계산 엔진", () => {
  it("메인(팀플): 첫 버튼용 프리셋이고 1순위 목 19~21시 6/6", () => {
    expect(PRESETS[0]).toBe(TEAM_PROJECT_PRESET);
    const top = computeSchedule(TEAM_PROJECT_PRESET.buildFallback(BASE).people).candidates[0];
    expect([top.date, top.start, top.end, top.availableNames.length, top.total]).toEqual(["2026-12-10", "19:00", "21:00", 6, 6]);
  });

  it("스터디: 1순위 수요일, 해석 불가 1명(예린) 분리", () => {
    const r = computeSchedule(STUDY_PRESET.buildFallback(BASE).people);
    expect(r.candidates[0].date).toBe("2026-12-09");
    expect(r.candidates[0].availableNames).toEqual(expect.arrayContaining(["현우", "수빈", "태민"]));
    expect(r.unresolved.unparsed).toEqual(["예린"]);
  });

  it("동아리: 미응답 1명(서진) 감지, 1순위 목요일", () => {
    const r = computeSchedule(CLUB_PRESET.buildFallback(BASE).people);
    expect(r.unresolved.noReply).toEqual(["서진"]);
    expect(r.candidates[0].date).toBe("2026-12-10");
    expect(r.candidates[0].availableNames).toEqual(expect.arrayContaining(["지수", "민호", "유나"]));
  });

  it("폴백의 근거 줄은 모두 실제 줄 범위 안", () => {
    for (const p of PRESETS) {
      const fb = p.buildFallback(BASE);
      for (const person of fb.people) for (const n of person.evidenceLines) expect(fb.lines[n - 1]).toContain(person.name);
    }
  });

  it("findPreset: 공백·줄바꿈 차이를 무시하고 찾는다", () => {
    expect(findPreset(`  ${STUDY_PRESET.messages.replace(/\n/g, "\r\n")}\n\n`)?.id).toBe("study");
    expect(findPreset("민지: 아무거나")).toBeUndefined();
  });
});
