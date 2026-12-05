/**
 * 「예시 데이터로 체험하기」 프리셋 + Gemini 실패 시 폴백 결과
 * 초기 작성: jeehwanhee · 이후 소유: Clobas0 (프리셋 추가·문구 개선)
 * 날짜는 baseDate 기준 "다음 주"로 계산되므로 언제 열어도 미래 날짜가 나온다.
 */
import type { ParsedPerson, ParseResponse, SlotKind, TimeSlot } from "@/lib/schema";
import { addDays, nextMonday } from "@/lib/dates";

export interface Preset {
  id: string;
  label: string;
  messages: string;
}

/** 팀플 단톡방 답장 6명 (줄 번호 1~7) */
export const TEAM_PROJECT_PRESET: Preset = {
  id: "team-project",
  label: "전공 팀플 6명",
  messages: [
    "[팀장 민지] 다음 주 회의 가능한 시간 답장 부탁해!",
    "민지: 나는 화목 저녁 7시 이후면 다 돼",
    "준호: 월수는 알바라 안 되고 나머지 저녁은 괜찮아",
    "서연: 목요일 6시~10시 가능! 화요일은 아마 될 듯",
    "도윤: 금요일 빼고 다 괜찮음 근데 밤 9시 전까지만",
    "하은: 화 목 19시~22시",
    "지훈: 목 저녁 ㄱㄴ, 화요일은 웬만하면 피하고 싶어",
  ].join("\n"),
};

export const PRESETS: readonly Preset[] = [TEAM_PROJECT_PRESET];

/* ---------- 폴백 결과 (사전 검증된 해석) ---------- */

type DaySpec = { day: number; start: string; end: string; kind: SlotKind };

/** day: 0=다음 주 월 … 6=다음 주 일 */
function slotsFor(monday: string, specs: DaySpec[]): TimeSlot[] {
  return specs.map((s) => ({ date: addDays(monday, s.day), start: s.start, end: s.end, kind: s.kind }));
}

const EVENING = { start: "18:00", end: "23:00" };
const range = (days: number[], start: string, end: string, kind: SlotKind): DaySpec[] =>
  days.map((day) => ({ day, start, end, kind }));

export function buildTeamProjectFallback(baseDate: string, rangeDays = 7): ParseResponse {
  const mon = nextMonday(baseDate);
  const people: ParsedPerson[] = [
    {
      name: "민지",
      status: "confirmed",
      slots: slotsFor(mon, range([1, 3], "19:00", "23:00", "available")),
      evidenceLines: [2],
      summary: "화·목 19시 이후 가능",
    },
    {
      name: "준호",
      status: "confirmed",
      slots: slotsFor(mon, [
        ...range([0, 2], EVENING.start, EVENING.end, "unavailable"),
        ...range([1, 3, 4, 5, 6], EVENING.start, EVENING.end, "available"),
      ]),
      evidenceLines: [3],
      summary: "월·수 불가, 나머지 저녁 가능",
    },
    {
      name: "서연",
      status: "conditional",
      slots: slotsFor(mon, [
        { day: 3, start: "18:00", end: "22:00", kind: "available" },
        { day: 1, start: EVENING.start, end: EVENING.end, kind: "conditional" },
      ]),
      evidenceLines: [4],
      summary: "목 18~22시 가능, 화요일은 조건부(아마)",
    },
    {
      name: "도윤",
      status: "confirmed",
      slots: slotsFor(mon, [
        ...range([0, 1, 2, 3, 5, 6], "09:00", "21:00", "available"),
        { day: 4, start: "09:00", end: "23:00", kind: "unavailable" },
      ]),
      evidenceLines: [5],
      summary: "금 제외 매일 21시 전까지 가능",
    },
    {
      name: "하은",
      status: "confirmed",
      slots: slotsFor(mon, range([1, 3], "19:00", "22:00", "available")),
      evidenceLines: [6],
      summary: "화·목 19~22시 가능",
    },
    {
      name: "지훈",
      status: "conditional",
      slots: slotsFor(mon, [
        { day: 3, start: EVENING.start, end: EVENING.end, kind: "available" },
        { day: 1, start: EVENING.start, end: EVENING.end, kind: "conditional" },
      ]),
      evidenceLines: [7],
      summary: "목 저녁 가능, 화요일은 가급적 피함(조건부)",
    },
  ];

  return {
    people,
    baseDate,
    rangeDays,
    source: "fallback",
    lines: TEAM_PROJECT_PRESET.messages.split("\n"),
    warnings: [],
  };
}
