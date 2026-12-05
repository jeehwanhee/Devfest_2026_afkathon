import { describe, expect, it } from "vitest";
import { computeSchedule } from "@/lib/analyzer";
import { buildTeamProjectFallback } from "@/data/presets";

describe("computeSchedule (예시 데이터)", () => {
  // 2026-12-05(토) 기준 → 다음 주 목요일 = 2026-12-10
  const parse = buildTeamProjectFallback("2026-12-05");
  const result = computeSchedule(parse.people);

  it("1순위는 다음 주 목요일 저녁, 6명 중 6명 가능", () => {
    const top = result.candidates[0];
    expect(top.date).toBe("2026-12-10");
    expect(top.availableNames).toHaveLength(6);
    expect(top.start).toBe("19:00");
    expect(top.end).toBe("21:00");
  });

  it("조건부 응답자를 따로 분리한다", () => {
    expect(result.unresolved.conditional).toEqual(["서연", "지훈"]);
  });

  it("최대 3개 후보, 전원 최소 60분", () => {
    expect(result.candidates.length).toBeLessThanOrEqual(3);
    for (const c of result.candidates) {
      expect(c.total).toBe(6);
    }
  });
});
