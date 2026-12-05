import { describe, expect, it } from "vitest";
import { verifyPeople } from "@/lib/parseValidation";
import type { ParsedPerson } from "@/lib/schema";

const BASE = "2026-12-05"; // 토 → 다음 주 12/07~12/13
const sunday = (date: string, line: string) => ({
  people: [
    {
      name: "하람",
      status: "confirmed",
      slots: [{ date, start: "14:00", end: "18:00", kind: "available" }],
      evidenceLines: [1],
      summary: "일 오후",
    } satisfies ParsedPerson,
  ],
  lines: [line],
});

describe("요일만 말한 답장은 '다음 주'로 보정", () => {
  it("'일요일 오후'를 이번 주 일요일(12/06)로 해석하면 다음 주 12/13로 옮긴다", () => {
    const { people: input, lines } = sunday("2026-12-06", "하람: 일요일 오후 2시~6시");
    const { people, warnings } = verifyPeople(input, 1, BASE, lines);
    expect(people[0].slots[0].date).toBe("2026-12-13");
    expect(warnings.some((w) => w.includes("다음 주"))).toBe(true);
  });

  it("'내일'·'이번 주'·날짜가 있으면 그대로 둔다", () => {
    for (const line of ["하람: 내일 오후 2시~6시", "하람: 이번 주 일요일 오후", "하람: 12월 6일 오후", "하람: 6일 오후"]) {
      const { people: input, lines } = sunday("2026-12-06", line);
      expect(verifyPeople(input, 1, BASE, lines).people[0].slots[0].date).toBe("2026-12-06");
    }
  });

  it("이미 다음 주 날짜면 바꾸지 않는다", () => {
    const { people: input, lines } = sunday("2026-12-13", "하람: 일요일 오후 2시~6시");
    expect(verifyPeople(input, 1, BASE, lines).people[0].slots[0].date).toBe("2026-12-13");
  });
});
