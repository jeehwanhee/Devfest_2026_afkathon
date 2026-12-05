/**
 * 「예시 데이터로 체험하기」 프리셋 3종 + AI 실패 시 폴백 결과 (사전 검증된 해석)
 * 소유: Clobas0 (사람 지시로 jeehwanhee 작성)
 * 날짜는 baseDate 기준 "다음 주"로 계산되므로 언제 열어도 미래 날짜가 나온다.
 */
import type { ParsedPerson, ParseResponse, SlotKind, TimeSlot } from "@/lib/schema";
import { addDays, nextMonday } from "@/lib/dates";

export interface Preset {
  id: string;
  /** 칩 버튼 문구 */
  label: string;
  messages: string;
  /** 단톡방 전체 인원(미응답자 감지용, 선택) */
  members?: string[];
  buildFallback: (baseDate: string, rangeDays?: number) => ParseResponse;
}

/** day: 0=다음 주 월 … 6=다음 주 일 */
type DaySpec = { day: number; start: string; end: string; kind: SlotKind };

const EVENING = { start: "18:00", end: "23:00" } as const;

function slotsFor(monday: string, specs: DaySpec[]): TimeSlot[] {
  return specs.map((s) => ({ date: addDays(monday, s.day), start: s.start, end: s.end, kind: s.kind }));
}

function days(list: number[], start: string, end: string, kind: SlotKind): DaySpec[] {
  return list.map((day) => ({ day, start, end, kind }));
}

type PersonSpec = Omit<ParsedPerson, "slots"> & { specs: DaySpec[] };

function makeFallback(messages: string, specs: PersonSpec[], members?: string[]) {
  return (baseDate: string, rangeDays = 7): ParseResponse => {
    const mon = nextMonday(baseDate);
    const people: ParsedPerson[] = specs.map(({ specs: s, ...rest }) => ({ ...rest, slots: slotsFor(mon, s) }));
    const named = new Set(people.map((p) => p.name));
    const noReply: ParsedPerson[] = (members ?? [])
      .filter((m) => !named.has(m))
      .map((name) => ({ name, status: "no_reply", slots: [], evidenceLines: [], summary: "답장 없음" }));
    return {
      people: [...people, ...noReply],
      baseDate,
      rangeDays,
      source: "fallback",
      lines: messages.split("\n"),
      warnings: [],
    };
  };
}

/* ---------- 1. 전공 팀플 6명 (메인 · Core flow 정답: 다음 주 목 19~21시 6/6) ---------- */

const TEAM_MESSAGES = [
  "[팀장 민지] 다음 주 회의 가능한 시간 답장 부탁해!",
  "민지: 나는 화목 저녁 7시 이후면 다 돼",
  "준호: 월수는 알바라 안 되고 나머지 저녁은 괜찮아",
  "서연: 목요일 6시~10시 가능! 화요일은 아마 될 듯",
  "도윤: 금요일 빼고 다 괜찮음 근데 밤 9시 전까지만",
  "하은: 화 목 19시~22시",
  "지훈: 목 저녁 ㄱㄴ, 화요일은 웬만하면 피하고 싶어",
].join("\n");

export const TEAM_PROJECT_PRESET: Preset = {
  id: "team-project",
  label: "전공 팀플 6명",
  messages: TEAM_MESSAGES,
  buildFallback: makeFallback(TEAM_MESSAGES, [
    { name: "민지", status: "confirmed", evidenceLines: [2], summary: "화·목 19시 이후 가능", specs: days([1, 3], "19:00", "23:00", "available") },
    {
      name: "준호", status: "confirmed", evidenceLines: [3], summary: "월·수 불가, 나머지 저녁 가능",
      specs: [...days([0, 2], EVENING.start, EVENING.end, "unavailable"), ...days([1, 3, 4, 5, 6], EVENING.start, EVENING.end, "available")],
    },
    {
      name: "서연", status: "conditional", evidenceLines: [4], summary: "목 18~22시 가능, 화요일은 조건부(아마)",
      specs: [{ day: 3, start: "18:00", end: "22:00", kind: "available" }, { day: 1, ...EVENING, kind: "conditional" }],
    },
    {
      name: "도윤", status: "confirmed", evidenceLines: [5], summary: "금 제외 매일 21시 전까지 가능",
      specs: [...days([0, 1, 2, 3, 5, 6], "09:00", "21:00", "available"), { day: 4, start: "09:00", end: "23:00", kind: "unavailable" }],
    },
    { name: "하은", status: "confirmed", evidenceLines: [6], summary: "화·목 19~22시 가능", specs: days([1, 3], "19:00", "22:00", "available") },
    {
      name: "지훈", status: "conditional", evidenceLines: [7], summary: "목 저녁 가능, 화요일은 가급적 피함(조건부)",
      specs: [{ day: 3, ...EVENING, kind: "available" }, { day: 1, ...EVENING, kind: "conditional" }],
    },
  ]),
};

/* ---------- 2. 알고리즘 스터디 5명 (해석 불가 1명 포함) ---------- */

const STUDY_MESSAGES = [
  "[스터디장 현우] 다음 주 평일 저녁 스터디 언제 돼?",
  "현우: 나는 화수 저녁 8시 이후",
  "수빈: 수요일 저녁 7시~11시 가능",
  "태민: 화요일은 야근이라 안 되고 수요일 8시 이후 ㄱㄴ",
  "예린: 아무 때나 괜찮아~",
  "동현: 수요일은 아마 될 듯, 9시 반까지만",
].join("\n");

export const STUDY_PRESET: Preset = {
  id: "study",
  label: "알고리즘 스터디 5명",
  messages: STUDY_MESSAGES,
  buildFallback: makeFallback(STUDY_MESSAGES, [
    { name: "현우", status: "confirmed", evidenceLines: [2], summary: "화·수 20시 이후 가능", specs: days([1, 2], "20:00", "23:00", "available") },
    { name: "수빈", status: "confirmed", evidenceLines: [3], summary: "수 19~23시 가능", specs: [{ day: 2, start: "19:00", end: "23:00", kind: "available" }] },
    {
      name: "태민", status: "confirmed", evidenceLines: [4], summary: "화 불가, 수 20시 이후 가능",
      specs: [{ day: 1, ...EVENING, kind: "unavailable" }, { day: 2, start: "20:00", end: "23:00", kind: "available" }],
    },
    { name: "예린", status: "unparsed", evidenceLines: [5], summary: "'아무 때나' — 구체 시간 확인 필요", specs: [] },
    {
      name: "동현", status: "conditional", evidenceLines: [6], summary: "수 21:30까지 조건부(아마)",
      specs: [{ day: 2, start: "18:00", end: "21:30", kind: "conditional" }],
    },
  ]),
};

/* ---------- 3. 동아리 정기회의 (미응답자 1명 감지) ---------- */

const CLUB_MESSAGES = [
  "[회장 지수] 다음 주 정기회의 시간 투표 대신 답장으로 받을게!",
  "지수: 월 목 저녁 6시 이후 다 됨",
  "민호: 목요일 6시~8시만 가능",
  "유나: 월요일 불가, 목요일 저녁 OK",
  "재원: 목 7시 이후는 아마 될 거야",
].join("\n");
const CLUB_MEMBERS = ["지수", "민호", "유나", "재원", "서진"];

export const CLUB_PRESET: Preset = {
  id: "club",
  label: "동아리 정기회의 (미응답 1명)",
  messages: CLUB_MESSAGES,
  members: CLUB_MEMBERS,
  buildFallback: makeFallback(
    CLUB_MESSAGES,
    [
      { name: "지수", status: "confirmed", evidenceLines: [2], summary: "월·목 18시 이후 가능", specs: days([0, 3], "18:00", "23:00", "available") },
      { name: "민호", status: "confirmed", evidenceLines: [3], summary: "목 18~20시만 가능", specs: [{ day: 3, start: "18:00", end: "20:00", kind: "available" }] },
      {
        name: "유나", status: "confirmed", evidenceLines: [4], summary: "월 불가, 목 저녁 가능",
        specs: [{ day: 0, start: "09:00", end: "23:00", kind: "unavailable" }, { day: 3, ...EVENING, kind: "available" }],
      },
      { name: "재원", status: "conditional", evidenceLines: [5], summary: "목 19시 이후 조건부(아마)", specs: [{ day: 3, start: "19:00", end: "23:00", kind: "conditional" }] },
    ],
    CLUB_MEMBERS,
  ),
};

/** 첫 번째가 메인(「예시 데이터로 체험하기」) */
export const PRESETS: readonly Preset[] = [TEAM_PROJECT_PRESET, STUDY_PRESET, CLUB_PRESET];

function normalize(text: string): string {
  return text.replace(/\r\n/g, "\n").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
}

/** 입력이 프리셋과 (공백 차이 무시하고) 같으면 그 프리셋 */
export function findPreset(messages: string): Preset | undefined {
  const n = normalize(messages);
  return PRESETS.find((p) => normalize(p.messages) === n);
}
