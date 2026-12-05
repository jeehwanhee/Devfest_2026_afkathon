import { describe, expect, it } from "vitest";
import { describeMeetingSlot } from "./formatters";

describe("describeMeetingSlot — 회의 길이 바꾸면 추천 회의 시간이 즉시 달라진다", () => {
  it("1시간: 19:00~20:00, 20:00까지 시작 가능", () => {
    expect(describeMeetingSlot("19:00", "21:00", 60)).toEqual({ start: "19:00", end: "20:00", latestStart: "20:00" });
  });
  it("30분: 19:00~19:30", () => {
    expect(describeMeetingSlot("19:00", "21:00", 30)).toEqual({ start: "19:00", end: "19:30", latestStart: "20:30" });
  });
  it("구간과 길이가 같으면 시작 조정 없음", () => {
    expect(describeMeetingSlot("19:00", "21:00", 120)).toEqual({ start: "19:00", end: "21:00", latestStart: null });
  });
  it("잘못된 입력이면 null", () => {
    expect(describeMeetingSlot("x", "21:00", 60)).toBeNull();
    expect(describeMeetingSlot("19:00", "21:00", 0)).toBeNull();
  });
});
