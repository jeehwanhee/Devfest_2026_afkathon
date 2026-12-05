import { describe, expect, it } from "vitest";
import type { Candidate, ParsedPerson } from "@/lib/schema";
import { buildAnnouncement, buildRemindMessage } from "./announcement";
import {
  buildEditableDates,
  formatMeetingDuration,
  isValidHhMm,
  normalizeHhMm,
  resolveEvidenceLines,
  summarizeSlots,
} from "./formatters";

describe("announcement templates", () => {
  const sampleCandidate: Candidate = {
    date: "2026-12-10",
    start: "19:00",
    end: "21:00",
    availableNames: ["민지", "준호", "서연", "도윤"],
    conditionalNames: ["지훈"],
    unavailableNames: [],
    unknownNames: ["하은"],
    total: 6,
  };

  it("includes title, date/time, available/conditional/unknown members, and share URL", () => {
    const text = buildAnnouncement(
      { candidate: sampleCandidate, title: "캡스톤 팀플 회의" },
      { shareUrl: "https://schedule-finder.example.com" },
    );

    expect(text).toContain("캡스톤 팀플 회의 일정 확정");
    expect(text).toContain("12/10(목) 19:00~21:00");
    expect(text).toContain("4/6명");
    expect(text).toContain("지훈");
    expect(text).toContain("하은");
    expect(text).toContain("https://schedule-finder.example.com");
  });

  it("falls back to default title when title is blank", () => {
    const text = buildAnnouncement({ candidate: sampleCandidate, title: "   " });
    expect(text).toContain("팀플 회의 일정 확정");
  });

  it("reflects selected meeting duration in announcement text", () => {
    const exactSpan = buildAnnouncement({ candidate: sampleCandidate }, { minMinutes: 120 });
    expect(exactSpan).toContain("12/10(목) 19:00~21:00 (2시간)");

    const shorterMin = buildAnnouncement({ candidate: sampleCandidate }, { minMinutes: 90 });
    expect(shorterMin).toContain("12/10(목) 19:00~21:00 (회의 길이 1시간 30분 기준)");
  });

  it("builds a reminder covering noReply, unparsed, conditional, and conflicts", () => {
    const remind = buildRemindMessage({
      noReply: ["영수"],
      unparsed: ["철수"],
      conditional: ["지훈"],
      conflicts: [{ name: "민수", lines: [2, 5], reason: "상충" }],
      title: "알고리즘 스터디",
      shareUrl: "https://schedule-finder.example.com",
    });

    expect(remind).toContain("알고리즘 스터디");
    expect(remind).toContain("영수");
    expect(remind).toContain("철수");
    expect(remind).toContain("지훈");
    expect(remind).toContain("민수");
    expect(remind).toContain("https://schedule-finder.example.com");
  });
});

describe("result formatters", () => {
  it("resolves valid and out-of-range evidence lines safely", () => {
    const lines = ["첫 줄", "민지: 목 19시 이후 가능"];
    const resolved = resolveEvidenceLines([2, 99, 2], lines);

    expect(resolved).toHaveLength(2);
    expect(resolved[0]).toEqual({
      lineNumber: 2,
      tag: "L002",
      text: "민지: 목 19시 이후 가능",
      valid: true,
    });
    expect(resolved[1]).toEqual({
      lineNumber: 99,
      tag: "L099",
      text: null,
      valid: false,
    });
  });

  it("formats meeting durations consistently with ConditionsBar", () => {
    expect(formatMeetingDuration(30)).toBe("30분");
    expect(formatMeetingDuration(60)).toBe("1시간");
    expect(formatMeetingDuration(90)).toBe("1시간 30분");
    expect(formatMeetingDuration(120)).toBe("2시간");
  });

  it("normalizes and validates HH:MM times", () => {
    expect(normalizeHhMm("9:30")).toBe("09:30");
    expect(normalizeHhMm("19")).toBe("19:00");
    expect(isValidHhMm("19:00")).toBe(true);
    expect(isValidHhMm("24:00")).toBe(true);
    expect(isValidHhMm("25:00")).toBe(false);
    expect(isValidHhMm("19:60")).toBe(false);
  });

  it("builds editable dates from existing slots and summarizes slots", () => {
    const people: ParsedPerson[] = [
      {
        name: "민지",
        status: "confirmed",
        slots: [{ date: "2026-12-10", start: "19:00", end: "22:00", kind: "available" }],
        evidenceLines: [2],
        summary: "목 저녁 가능",
      },
    ];
    const dates = buildEditableDates("2026-12-05", 7, people);
    expect(dates).toContain("2026-12-10");
    expect(dates.length).toBeGreaterThanOrEqual(7);

    expect(summarizeSlots(people[0].slots, "confirmed")).toContain("12/10(목) 19:00~22:00");
    expect(summarizeSlots([], "no_reply")).toBe("답장 없음");
  });
});
