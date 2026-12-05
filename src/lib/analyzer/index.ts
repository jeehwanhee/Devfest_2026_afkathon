/**
 * 계산 엔진 — 사람별 해석(ParsedPerson[]) → 추천 후보 Top K (순수 함수, LLM 없음)
 * 초기 작성: jeehwanhee (동작하는 기본 버전) · 이후 소유: wjdan6 (개선·테스트)
 * 시그니처(ComputeSchedule)는 src/lib/schema.ts 계약을 따른다.
 */
import type {
  Candidate,
  ComputeSchedule,
  HhMm,
  ParsedPerson,
  ScheduleOptions,
  ScheduleResult,
} from "@/lib/schema";

const SLOT_MINUTES = 30;
const DEFAULTS: Required<ScheduleOptions> = { minMinutes: 60, dayStart: "09:00", dayEnd: "23:00", topK: 3 };

export function toMinutes(t: HhMm): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function toHhMm(minutes: number): HhMm {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

type Mark = "available" | "conditional" | "unavailable" | "unknown";

/** 특정 사람의 [date, slotStart, slotStart+30) 상태. 불가 > 가능 > 조건부 우선 */
function markFor(person: ParsedPerson, date: string, start: number): Mark {
  if (person.status === "unparsed" || person.status === "no_reply") return "unknown";
  const end = start + SLOT_MINUTES;
  const covering = person.slots.filter(
    (s) => s.date === date && toMinutes(s.start) <= start && toMinutes(s.end) >= end,
  );
  if (covering.some((s) => s.kind === "unavailable")) return "unavailable";
  if (covering.some((s) => s.kind === "available")) return "available";
  if (covering.some((s) => s.kind === "conditional")) return "conditional";
  return "unavailable";
}

interface Block {
  date: string;
  start: number;
  end: number;
  marks: Mark[];
}

function signature(marks: Mark[]): string {
  return marks.join("|");
}

function toCandidate(block: Block, people: ParsedPerson[]): Candidate {
  const pick = (m: Mark) => people.filter((_, i) => block.marks[i] === m).map((p) => p.name);
  return {
    date: block.date,
    start: toHhMm(block.start),
    end: toHhMm(block.end),
    availableNames: pick("available"),
    conditionalNames: pick("conditional"),
    unavailableNames: pick("unavailable"),
    unknownNames: pick("unknown"),
    total: people.length,
  };
}

export const computeSchedule: ComputeSchedule = (people, opts) => {
  const o = { ...DEFAULTS, ...opts };
  const dates = [...new Set(people.flatMap((p) => p.slots.map((s) => s.date)))].sort();
  const dayStart = toMinutes(o.dayStart);
  const dayEnd = toMinutes(o.dayEnd);

  const blocks: Block[] = [];
  for (const date of dates) {
    let current = null as Block | null;
    for (let t = dayStart; t + SLOT_MINUTES <= dayEnd; t += SLOT_MINUTES) {
      const marks = people.map((p) => markFor(p, date, t));
      const usable = marks.some((m) => m === "available" || m === "conditional");
      if (current && usable && signature(current.marks) === signature(marks)) {
        current = { ...current, end: t + SLOT_MINUTES };
        continue;
      }
      if (current) blocks.push(current);
      current = usable ? { date, start: t, end: t + SLOT_MINUTES, marks } : null;
    }
    if (current) blocks.push(current);
  }

  const candidates = blocks
    .filter((b) => b.end - b.start >= o.minMinutes)
    .map((b) => toCandidate(b, people))
    .sort(
      (a, b) =>
        b.availableNames.length - a.availableNames.length ||
        b.availableNames.length + b.conditionalNames.length -
          (a.availableNames.length + a.conditionalNames.length) ||
        a.date.localeCompare(b.date) ||
        a.start.localeCompare(b.start),
    )
    .slice(0, o.topK);

  const result: ScheduleResult = {
    candidates,
    unresolved: {
      noReply: people.filter((p) => p.status === "no_reply").map((p) => p.name),
      unparsed: people.filter((p) => p.status === "unparsed").map((p) => p.name),
      conditional: people.filter((p) => p.status === "conditional").map((p) => p.name),
      conflicts: [],
    },
  };
  return result;
};

export default computeSchedule;
