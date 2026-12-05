import { describe, expect, it } from "vitest";
import { CLUB_PRESET, STUDY_PRESET, TEAM_PROJECT_PRESET } from "@/data/samples/presets";
import { computeSchedule } from "@/lib/analyzer";
import type { ParsedPerson } from "@/lib/schema";
import { buildAnnouncement, buildRemindMessage } from "./announcement";
import { buildEditableDates, resolveEvidenceLines } from "./formatters";

const BASE_DATE = "2026-12-05";

describe("result integration across all 3 presets and inline-edit recalculation", () => {
  it("TEAM_PROJECT_PRESET yields 6/6 unanimous top candidate with valid evidence lines", () => {
    const parse = TEAM_PROJECT_PRESET.buildFallback(BASE_DATE);
    const schedule = computeSchedule(parse.people);

    expect(schedule.candidates.length).toBeGreaterThanOrEqual(1);
    const top = schedule.candidates[0];
    expect(top.total).toBe(6);
    expect(top.availableNames).toHaveLength(6);
    expect(top.start).toBe("19:00");
    expect(top.end).toBe("21:00");

    for (const person of parse.people) {
      const resolved = resolveEvidenceLines(person.evidenceLines, parse.lines);
      expect(resolved.length).toBeGreaterThan(0);
      expect(resolved.every((ev) => ev.valid && Boolean(ev.text))).toBe(true);
    }

    const announcement = buildAnnouncement(
      { candidate: top, title: "팀플 회의" },
      { shareUrl: "https://schedule-finder.run.app", minMinutes: 120 },
    );
    expect(announcement).toContain("6/6명");
    expect(announcement).toContain("(2시간)");
    expect(announcement).toContain("https://schedule-finder.run.app");
  });

  it("STUDY_PRESET flags unparsed member and recalculates immediately after inline edit", () => {
    const parse = STUDY_PRESET.buildFallback(BASE_DATE);
    const before = computeSchedule(parse.people);

    expect(before.unresolved.unparsed).toContain("예린");
    const topBefore = before.candidates[0];
    expect(topBefore.unknownNames).toContain("예린");
    const countBefore = topBefore.availableNames.length;

    const editableDates = buildEditableDates(parse.baseDate, parse.rangeDays, parse.people);
    const updatedPeople: ParsedPerson[] = parse.people.map((person) =>
      person.name === "예린"
        ? {
            ...person,
            status: "confirmed",
            slots: editableDates.map((date) => ({
              date,
              start: "09:00",
              end: "23:00",
              kind: "available",
            })),
            summary: "후보 기간 전체 09:00~23:00 가능 (직접 반영)",
          }
        : person,
    );

    const after = computeSchedule(updatedPeople);
    expect(after.unresolved.unparsed).not.toContain("예린");
    expect(after.candidates[0].availableNames).toContain("예린");
    expect(after.candidates[0].availableNames.length).toBe(countBefore + 1);
  });

  it("CLUB_PRESET separates no_reply member and generates reminder naming them", () => {
    const parse = CLUB_PRESET.buildFallback(BASE_DATE);
    const schedule = computeSchedule(parse.people);

    expect(schedule.unresolved.noReply).toContain("서진");
    expect(schedule.candidates[0].unknownNames).toContain("서진");

    const remind = buildRemindMessage({
      noReply: schedule.unresolved.noReply,
      unparsed: schedule.unresolved.unparsed,
      conditional: schedule.unresolved.conditional,
      conflicts: schedule.unresolved.conflicts,
      title: "동아리 정기회의",
    });
    expect(remind).toContain("서진");
    expect(remind).toContain("재원");
  });

  it("resolves conflicting slots after inline edit and clears unresolved.conflicts", () => {
    const people: ParsedPerson[] = [
      {
        name: "민수",
        status: "confirmed",
        evidenceLines: [1, 2],
        summary: "목 19~21시 가능/불가 상충",
        slots: [
          { date: "2026-12-10", start: "19:00", end: "21:00", kind: "available" },
          { date: "2026-12-10", start: "19:00", end: "21:00", kind: "unavailable" },
        ],
      },
      {
        name: "지영",
        status: "confirmed",
        evidenceLines: [3],
        summary: "목 19~21시 가능",
        slots: [{ date: "2026-12-10", start: "19:00", end: "21:00", kind: "available" }],
      },
    ];

    const before = computeSchedule(people);
    expect(before.unresolved.conflicts).toHaveLength(1);
    expect(before.unresolved.conflicts[0].name).toBe("민수");
    expect(before.unresolved.conflicts[0].lines).toEqual([1, 2]);
    expect(before.candidates[0].unknownNames).toContain("민수");

    // Simulate user deleting the conflicting unavailable slot via inline editor
    const fixedPeople = people.map((p) =>
      p.name === "민수"
        ? { ...p, slots: p.slots.filter((s) => s.kind !== "unavailable") }
        : p,
    );

    const after = computeSchedule(fixedPeople);
    expect(after.unresolved.conflicts).toHaveLength(0);
    expect(after.candidates[0].availableNames).toEqual(["민수", "지영"]);
  });
});
