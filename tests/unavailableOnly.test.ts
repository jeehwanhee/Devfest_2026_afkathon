import { describe, expect, it } from "vitest";
import { fillFromUnavailableOnly } from "@/lib/unavailableOnly";
import { computeSchedule } from "@/lib/analyzer";
import type { ParsedPerson } from "@/lib/schema";

const p = (name: string, slots: [string, string, string][], kind: "unavailable" | "available" = "unavailable"): ParsedPerson => ({
  name,
  status: "confirmed",
  slots: slots.map(([date, start, end]) => ({ date, start, end, kind })),
  evidenceLines: [1],
  summary: "",
});

describe("불가 시간만 적은 답장 → 언급된 날짜의 나머지 시간을 가능으로", () => {
  it("화요일 11~15 불가면 화 09~11, 15~23 가능을 채운다", () => {
    const { people, filledNames } = fillFromUnavailableOnly([p("민재", [["2026-12-08", "11:00", "15:00"]])]);
    const avail = people[0].slots.filter((s) => s.kind === "available").map((s) => `${s.start}-${s.end}`);
    expect(avail).toEqual(["09:00-11:00", "15:00-23:00"]);
    expect(filledNames).toEqual(["민재"]);
  });

  it("그룹에서 언급된 다른 날(다른 사람이 적은 금요일)은 하루 전체 가능", () => {
    const { people } = fillFromUnavailableOnly([
      p("민재", [["2026-12-08", "11:00", "15:00"]]),
      p("현빈", [["2026-12-11", "15:00", "22:00"]]),
    ]);
    const friday = people[0].slots.filter((s) => s.date === "2026-12-11");
    expect(friday).toEqual([{ date: "2026-12-11", start: "09:00", end: "23:00", kind: "available" }]);
  });

  it("가능 시간을 적은 사람은 건드리지 않는다", () => {
    const original = p("지수", [["2026-12-08", "19:00", "21:00"]], "available");
    const { people, filledNames } = fillFromUnavailableOnly([original]);
    expect(people[0]).toEqual(original);
    expect(filledNames).toEqual([]);
  });

  it("실제 단톡(7명 불가만) 케이스: 30분·최소 1명에서도 후보가 나온다", () => {
    const { people } = fillFromUnavailableOnly([
      p("권민재", [["2026-12-08", "11:00", "15:00"], ["2026-12-09", "09:00", "10:30"], ["2026-12-10", "11:00", "15:00"]]),
      p("이드림", [["2026-12-08", "12:00", "16:30"], ["2026-12-09", "13:00", "17:00"], ["2026-12-10", "09:00", "15:00"]]),
      p("지환희", [["2026-12-08", "09:00", "11:00"], ["2026-12-08", "14:00", "19:00"], ["2026-12-09", "09:00", "11:00"], ["2026-12-09", "14:00", "22:00"], ["2026-12-10", "17:00", "20:00"], ["2026-12-11", "14:00", "19:00"]]),
      p("윤현빈", [["2026-12-08", "13:30", "16:00"], ["2026-12-09", "09:00", "10:30"], ["2026-12-09", "13:00", "21:00"], ["2026-12-10", "17:30", "20:00"], ["2026-12-11", "15:00", "22:00"]]),
      p("김태현", [["2026-12-08", "09:00", "11:00"], ["2026-12-08", "14:00", "16:30"], ["2026-12-09", "10:00", "17:00"], ["2026-12-10", "13:00", "15:00"]]),
      p("정은욱", [["2026-12-08", "13:30", "16:00"], ["2026-12-09", "13:00", "19:00"], ["2026-12-11", "19:00", "20:00"]]),
      p("김도율", [["2026-12-08", "18:00", "20:00"], ["2026-12-09", "09:00", "12:00"], ["2026-12-10", "12:00", "15:00"], ["2026-12-10", "17:00", "19:00"], ["2026-12-11", "18:00", "21:00"]]),
    ]);
    const top = computeSchedule(people, { minMinutes: 60 }).candidates[0];
    expect(top).toBeDefined();
    expect(top.availableNames.length).toBe(7);
  });
});
