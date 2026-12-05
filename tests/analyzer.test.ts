import assert from "node:assert/strict";
import { test } from "vitest";
import { computeSchedule } from "@/lib/analyzer";
import type { ParsedPerson, SlotKind, TimeSlot } from "@/lib/schema";

const monday = "2026-12-07";
const tuesday = "2026-12-08";

function slot(start: string, end: string, kind: SlotKind = "available", date = monday): TimeSlot {
  return { date, start, end, kind };
}

function person(
  name: string,
  slots: TimeSlot[],
  status: ParsedPerson["status"] = "confirmed",
  evidenceLines: number[] = [],
): ParsedPerson {
  return { name, slots, status, evidenceLines, summary: "" };
}

test("finds the unique hour that works for all six people and returns three candidates", () => {
  const people = [
    person("민지", [slot("18:00", "20:30")]),
    person("준호", [slot("19:00", "22:00")]),
    person("서연", [slot("18:30", "20:00")]),
    person("지훈", [slot("19:00", "21:00")]),
    person("유진", [slot("17:30", "20:00")]),
    person("도윤", [slot("18:30", "22:00")]),
  ];
  const snapshot = structuredClone(people);
  const result = computeSchedule(people);

  assert.equal(result.candidates.length, 3);
  assert.deepEqual(result.candidates[0], {
    date: monday, start: "19:00", end: "20:00",
    availableNames: people.map(({ name }) => name),
    conditionalNames: [], unavailableNames: [], unknownNames: [], total: 6,
  });
  assert.equal(result.candidates.filter((candidate) => candidate.availableNames.length === 6).length, 1);
  assert.deepEqual(people, snapshot);
});

test("ranks by confirmed count, conditional count, then earliest date and start", () => {
  const result = computeSchedule([
    person("민지", [slot("18:00", "19:00"), slot("20:00", "21:00"), slot("18:00", "19:30", "available", tuesday)]),
    person("준호", [slot("20:00", "21:00", "conditional"), slot("18:00", "19:30", "available", tuesday)]),
  ]);
  assert.deepEqual(result.candidates.map(({ date, start }) => [date, start]), [
    [tuesday, "18:00"], [monday, "20:00"], [monday, "18:00"],
  ]);
  assert.equal(result.candidates[0].end, "19:30");
  assert.deepEqual(result.candidates[1].conditionalNames, ["준호"]);
});

test("unions adjacent positive intervals and requires coverage of the whole meeting", () => {
  const result = computeSchedule([
    person("민지", [slot("18:00", "18:20"), slot("18:20", "19:00")]),
    person("준호", [slot("18:00", "18:20"), slot("18:21", "19:00")]),
    person("서연", [slot("18:00", "18:40"), slot("18:40", "19:00", "conditional")]),
  ]);
  assert.deepEqual(result.candidates[0].availableNames, ["민지"]);
  assert.deepEqual(result.candidates[0].conditionalNames, ["서연"]);
  assert.deepEqual(result.candidates[0].unknownNames, ["준호"]);
});

test("separates explicit unavailability, conditional replies, missing replies and unparsed replies", () => {
  const result = computeSchedule([
    person("민지", [slot("18:00", "19:00")]),
    person("준호", [slot("18:30", "18:45", "unavailable")]),
    person("서연", [slot("18:00", "19:00", "conditional")], "conditional"),
    person("지훈", [slot("18:00", "19:00")], "no_reply"),
    person("유진", [slot("18:00", "19:00")], "unparsed"),
    person("도윤", [slot("17:00", "18:00", "unavailable")]),
  ]);
  assert.deepEqual(result.candidates[0], {
    date: monday, start: "18:00", end: "19:00",
    availableNames: ["민지"], conditionalNames: ["서연"],
    unavailableNames: ["준호"], unknownNames: ["지훈", "유진", "도윤"], total: 6,
  });
  assert.deepEqual(result.unresolved, {
    noReply: ["지훈"], unparsed: ["유진"], conditional: ["서연"], conflicts: [],
  });
});

test("keeps contested times out of confirmed counts and preserves the source lines", () => {
  const people = [
    person("민지", [slot("17:00", "19:00")], "confirmed", [7, 2, 2]),
    person("준호", [slot("17:00", "19:00")]),
    person(" 민지 ", [slot("18:30", "19:00", "unavailable")], "confirmed", [9]),
    person("민지", [slot("17:00", "19:00", "available", tuesday)], "confirmed", [11]),
  ];
  const result = computeSchedule(people);
  assert.deepEqual(result.candidates[0].availableNames, ["민지", "준호"]);
  assert.deepEqual(result.candidates[1].unknownNames, ["민지"]);
  assert.equal(result.candidates[1].total, 2);
  assert.equal(result.unresolved.conflicts.length, 1);
  assert.deepEqual(result.unresolved.conflicts[0].lines, [2, 7, 9]);
  assert.match(result.unresolved.conflicts[0].reason, /2026-12-07 18:30~19:00/);

  const corrected = computeSchedule(people.slice(0, 2));
  assert.deepEqual(corrected.unresolved.conflicts, []);
  assert.deepEqual(corrected.candidates[0].availableNames, ["민지", "준호"]);
  assert.equal(corrected.candidates[0].end, "19:00");
});

test("honors day limits and duration without advertising partial slots", () => {
  const result = computeSchedule([person("민지", [slot("17:00", "21:00")])], {
    dayStart: "17:01", dayEnd: "20:05", minMinutes: 61,
  });
  assert.deepEqual(result.candidates.map(({ start, end }) => [start, end]), [
    ["17:30", "20:00"],
  ]);
  assert.deepEqual(computeSchedule([person("민지", [slot("17:00", "21:00")])], { minMinutes: 241 }).candidates, []);
});

test("accepts midnight as an end boundary and ignores malformed or inverted windows", () => {
  const result = computeSchedule([person("민지", [
    slot("23:00", "24:00"), slot("09:00", "15:00", "available", "2026-02-30"),
    slot("12:00", "11:00"), slot("01:99", "05:00"), slot("24:00", "24:30"),
  ])], { dayStart: "00:00", dayEnd: "24:00" });
  assert.deepEqual(result.candidates.map(({ date, start, end }) => [date, start, end]), [
    [monday, "23:00", "24:00"],
  ]);
});

test("returns no recommendation when there is no positive coverage", () => {
  assert.deepEqual(computeSchedule([]).candidates, []);
  const result = computeSchedule([
    person("민지", [slot("18:00", "22:00", "unavailable")]),
    person("준호", [], "no_reply"),
  ]);
  assert.deepEqual(result.candidates, []);
  assert.deepEqual(result.unresolved.noReply, ["준호"]);
  assert.deepEqual(computeSchedule([person("민지", [slot("18:00", "19:00")])], { topK: 0 }).candidates, []);
});

test("rejects invalid search options", () => {
  assert.throws(() => computeSchedule([], { minMinutes: 0 }), RangeError);
  assert.throws(() => computeSchedule([], { topK: -1 }), RangeError);
  assert.throws(() => computeSchedule([], { dayStart: "20:00", dayEnd: "08:00" }), RangeError);
});
