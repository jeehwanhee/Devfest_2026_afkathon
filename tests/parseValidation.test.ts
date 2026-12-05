import { describe, expect, it } from "vitest";
import { ParseRequestSchema, addNoReplyMembers, verifyPeople } from "@/lib/parseValidation";
import { buildPrompt } from "@/lib/gemini";
import { nextMonday, todayInSeoul, formatShort } from "@/lib/dates";
import type { ParsedPerson } from "@/lib/schema";

const person = (over: Partial<ParsedPerson>): ParsedPerson => ({
  name: "민지",
  status: "confirmed",
  slots: [{ date: "2026-12-10", start: "19:00", end: "21:00", kind: "available" }],
  evidenceLines: [2],
  summary: "목 19~21시",
  ...over,
});

describe("verifyPeople", () => {
  it("존재하지 않는 근거 줄을 제거하고 경고한다", () => {
    const { people, warnings } = verifyPeople([person({ evidenceLines: [2, 99] })], 7);
    expect(people[0].evidenceLines).toEqual([2]);
    expect(warnings).toHaveLength(1);
  });

  it("근거가 하나도 없으면 해석 불가로 강등한다", () => {
    const { people } = verifyPeople([person({ evidenceLines: [0] })], 7);
    expect(people[0].status).toBe("unparsed");
    expect(people[0].slots).toEqual([]);
  });

  it("시작이 끝보다 늦은 슬롯은 버린다", () => {
    const { people } = verifyPeople(
      [person({ slots: [{ date: "2026-12-10", start: "21:00", end: "19:00", kind: "available" }] })],
      7,
    );
    expect(people[0].slots).toEqual([]);
  });

  it("입력 배열을 변경하지 않는다", () => {
    const input = [person({ evidenceLines: [2, 99] })];
    verifyPeople(input, 7);
    expect(input[0].evidenceLines).toEqual([2, 99]);
  });
});

describe("addNoReplyMembers", () => {
  it("멤버 목록에 있지만 답장이 없는 사람을 추가한다", () => {
    const out = addNoReplyMembers([person({})], ["민지", "준호"]);
    expect(out.map((p) => [p.name, p.status])).toEqual([
      ["민지", "confirmed"],
      ["준호", "no_reply"],
    ]);
  });
});

describe("ParseRequestSchema", () => {
  it("빈 입력을 거부한다", () => {
    expect(ParseRequestSchema.safeParse({ messages: "   " }).success).toBe(false);
  });
  it("6000자 초과를 거부한다", () => {
    expect(ParseRequestSchema.safeParse({ messages: "a".repeat(6001) }).success).toBe(false);
  });
});

describe("dates / prompt", () => {
  it("토요일 기준 다음 주 월요일", () => {
    expect(nextMonday("2026-12-05")).toBe("2026-12-07");
    expect(nextMonday("2026-12-07")).toBe("2026-12-14");
  });
  it("짧은 날짜 표기", () => {
    expect(formatShort("2026-12-10")).toBe("12/10(목)");
  });
  it("서울 기준 오늘 (UTC 15시 = 다음 날)", () => {
    expect(todayInSeoul(new Date("2026-12-05T15:30:00Z"))).toBe("2026-12-06");
  });
  it("프롬프트에 기준일·줄 번호가 들어간다", () => {
    const prompt = buildPrompt(["민지: 목 저녁"], "2026-12-05", 7);
    expect(prompt).toContain("2026-12-05(토)");
    expect(prompt).toContain("L001: 민지: 목 저녁");
    expect(prompt).toContain("2026-12-07(월)");
  });
});

describe("verifyPeople 과거 날짜", () => {
  it("기준일보다 과거 날짜 슬롯은 제외하고 경고한다", () => {
    const { people, warnings } = verifyPeople(
      [person({ slots: [
        { date: "2026-12-04", start: "10:00", end: "12:00", kind: "available" },
        { date: "2026-12-12", start: "10:00", end: "12:00", kind: "available" },
      ] })],
      7,
      "2026-12-05",
    );
    expect(people[0].slots.map((s) => s.date)).toEqual(["2026-12-12"]);
    expect(warnings.some((w) => w.includes("지난 날짜"))).toBe(true);
  });
});
