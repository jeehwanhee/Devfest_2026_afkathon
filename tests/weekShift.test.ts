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

describe("요일 표현이 없는 답장은 보정하지 않는다 (Gkadudcks 실사용 버그)", () => {
  it("'다들 오늘 몇시에 시간 되시나요' + '2시~6시 가능' → 오늘(12/05) 유지", () => {
    const people: ParsedPerson[] = [
      { name: "함영찬", status: "confirmed", slots: [{ date: "2026-12-05", start: "14:00", end: "18:00", kind: "available" }], evidenceLines: [2], summary: "" },
    ];
    const lines = ["[컴공 23 허정무] 다들 오늘 몇시에 시간 되시나요", "[함영찬] 동아리 활동이 있어서 2시 ~ 6시까지 가능합니다"];
    expect(verifyPeople(people, 2, BASE, lines).people[0].slots[0].date).toBe("2026-12-05");
  });

  it("'화목 저녁', '토 오전'처럼 요일 글자만 있어도 요일 표현으로 본다", () => {
    for (const line of ["하람: 일 오후 2시~6시", "하람: 토일 오후", "하람: 일요일 오후"]) {
      const { people: input, lines } = sunday("2026-12-06", line);
      expect(verifyPeople(input, 1, BASE, lines).people[0].slots[0].date).toBe("2026-12-13");
    }
  });

  it("'일정', '일찍' 같은 단어의 '일'은 요일로 보지 않는다", () => {
    const { people: input, lines } = sunday("2026-12-06", "하람: 일정 상 일찍 2시~6시 가능");
    expect(verifyPeople(input, 1, BASE, lines).people[0].slots[0].date).toBe("2026-12-06");
  });
});

describe("대화 전체가 '오늘/이번 주' 맥락이면 보정하지 않는다", () => {
  it("질문 줄에 '오늘'이 있고 '다음 주' 언급이 없으면 '토요일 2~6시'도 오늘 유지", () => {
    const people: ParsedPerson[] = [
      { name: "영찬", status: "confirmed", slots: [{ date: "2026-12-06", start: "14:00", end: "18:00", kind: "available" }], evidenceLines: [2], summary: "" },
    ];
    const lines = ["[허정무] 다들 오늘 내일 몇시에 시간 되시나요", "[영찬] 일요일 2시~6시 가능"];
    expect(verifyPeople(people, 2, BASE, lines).people[0].slots[0].date).toBe("2026-12-06");
  });
  it("'다음 주' 언급이 함께 있으면 기존대로 다음 주로 보정", () => {
    const people: ParsedPerson[] = [
      { name: "영찬", status: "confirmed", slots: [{ date: "2026-12-06", start: "14:00", end: "18:00", kind: "available" }], evidenceLines: [2], summary: "" },
    ];
    const lines = ["[허정무] 오늘 공지: 다음 주 회의 언제 돼?", "[영찬] 일요일 2시~6시 가능"];
    expect(verifyPeople(people, 2, BASE, lines).people[0].slots[0].date).toBe("2026-12-13");
  });
});
