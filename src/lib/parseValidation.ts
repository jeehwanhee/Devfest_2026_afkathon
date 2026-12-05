/**
 * LLM 출력 검증 (소유: jeehwanhee) — "LLM은 해석, 코드는 검증"
 * - zod 스키마 검증
 * - 근거 줄 번호가 실제 입력 범위 안에 있는지 확인, 없으면 제거
 * - 근거가 하나도 남지 않은 사람은 해석 불가(unparsed)로 강등
 */
import { z } from "zod";
import type { ParsedPerson, TimeSlot } from "./schema";
import { addDays, nextMonday } from "./dates";

const HHMM = /^([01]\d|2[0-4]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const TimeSlotSchema = z.object({
  date: z.string().regex(DATE),
  start: z.string().regex(HHMM),
  end: z.string().regex(HHMM),
  kind: z.enum(["available", "unavailable", "conditional"]),
});

export const ParsedPersonSchema = z.object({
  name: z.string().trim().min(1).max(30),
  status: z.enum(["confirmed", "conditional", "unparsed", "no_reply"]),
  slots: z.array(TimeSlotSchema).max(60),
  evidenceLines: z.array(z.number().int()).max(20),
  summary: z.string().max(120),
});

export const LlmOutputSchema = z.object({ people: z.array(ParsedPersonSchema).max(30) });

export const ParseRequestSchema = z.object({
  messages: z.string().trim().min(1, "답장 내용을 붙여넣어 주세요.").max(6000, "6,000자 이하로 붙여넣어 주세요."),
  baseDate: z.string().regex(DATE).optional(),
  rangeDays: z.number().int().min(1).max(21).optional(),
  members: z.array(z.string().trim().min(1).max(30)).max(30).optional(),
});

/** 근거 줄 검증 + 시간 순서 검증. 새 배열을 반환한다(입력 불변). */
export function verifyPeople(
  people: ParsedPerson[],
  lineCount: number,
  baseDate?: string,
  lines?: string[],
): { people: ParsedPerson[]; warnings: string[] } {
  const warnings: string[] = [];
  const verified = people.map((p) => {
    const evidenceLines = [...new Set(p.evidenceLines)].filter((n) => n >= 1 && n <= lineCount).sort((a, b) => a - b);
    const kept = p.slots.filter((s) => s.start < s.end && (!baseDate || s.date >= baseDate));
    const slots = baseDate && lines ? shiftWeekdayOnlyToNextWeek(kept, evidenceLines, lines, baseDate) : kept;
    if (slots.some((s, i) => s.date !== kept[i].date)) {
      warnings.push(`${p.name}: 요일만 말한 답장을 '다음 주' 날짜로 맞췄습니다.`);
    }
    if (baseDate && p.slots.some((s) => s.date < baseDate)) {
      warnings.push(`${p.name}: 지난 날짜로 해석된 시간을 제외했습니다.`);
    }
    if (evidenceLines.length !== p.evidenceLines.length) {
      warnings.push(`${p.name}: 존재하지 않는 근거 줄을 제거했습니다.`);
    }
    if (p.status !== "no_reply" && evidenceLines.length === 0) {
      warnings.push(`${p.name}: 근거 줄을 찾지 못해 '해석 불가'로 표시했습니다.`);
      return { ...p, status: "unparsed" as const, slots: [], evidenceLines };
    }
    return { ...p, evidenceLines, slots };
  });
  return { people: verified, warnings };
}

/** 요일 표현: '수요일' 또는 단독 요일 글자('화목', '토 오전', '일:') — '일정'·'일찍'의 '일'은 제외 */
const WEEKDAY_HINT = /[월화수목금토일]요일|(?:^|[^가-힣])[월화수목금토일]{1,7}(?=[^가-힣]|$)/;

/** 이번 주를 가리키는 표현: 오늘·내일·모레·이번 주·구체 날짜(12월 6일, 6일, 12/6) */
const THIS_WEEK_HINT = /오늘|내일|모레|이번\s*주|금주|\d{1,2}\s*일|\d{1,2}\s*\/\s*\d{1,2}/;

/**
 * 요일만 말한 답장은 '다음 주' 규칙 (프롬프트와 동일) — LLM이 이번 주로 해석하면 코드가 +7일 보정
 * 근거 줄에 이번 주 표현이 있으면 그대로 둔다.
 */
function shiftWeekdayOnlyToNextWeek(slots: TimeSlot[], evidenceLines: number[], lines: string[], baseDate: string): TimeSlot[] {
  const weekStart = nextMonday(baseDate);
  const evidence = evidenceLines.map((n) => lines[n - 1] ?? "").join(" ");
  // 본인 줄에 요일 표현이 없으면(예: '2시~6시 가능') 질문 맥락(오늘 등)을 따른 AI 해석을 그대로 둔다
  if (THIS_WEEK_HINT.test(evidence) || !WEEKDAY_HINT.test(evidence)) return slots;
  // 대화 전체가 '오늘/내일/이번 주' 맥락이고 '다음 주' 언급이 없으면 이번 주 해석을 존중
  const all = lines.join(" ");
  if (/오늘|내일|모레|이번\s*주|금주/.test(all) && !/다음\s*주|차주/.test(all)) return slots;
  return slots.map((s) => (s.date < weekStart ? { ...s, date: addDays(s.date, 7) } : s));
}

/** 단톡방 인원 목록이 주어지면, 답장 없는 사람을 no_reply 로 추가 */
export function addNoReplyMembers(people: ParsedPerson[], members: string[] | undefined): ParsedPerson[] {
  if (!members?.length) return people;
  const names = new Set(people.map((p) => p.name));
  const missing = members
    .filter((m) => !names.has(m))
    .map<ParsedPerson>((name) => ({ name, status: "no_reply", slots: [], evidenceLines: [], summary: "답장 없음" }));
  return [...people, ...missing];
}
