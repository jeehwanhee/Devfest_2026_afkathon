/**
 * "불가 시간만" 적은 답장 보정 (소유: jeehwanhee)
 * 단톡에서 흔한 형식: "불가: 화 11:00~15:00, 수 9:00~10:30 …" → 적지 않은 시간은 가능하다는 뜻.
 * 계산 엔진은 '가능'으로 명시된 시간만 세므로, 불가만 적은 사람은 그룹이 언급한 날짜의
 * 하루 창(09:00~23:00)에서 불가 구간을 뺀 나머지를 '가능'으로 채운다. (원래 불가 슬롯은 유지)
 */
import type { ParsedPerson, TimeSlot } from "./schema";

export const DAY_START = "09:00";
export const DAY_END = "23:00";

const toMin = (t: string): number => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const toHhMm = (n: number): string => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

/** [start,end) 창에서 막힌 구간들을 뺀 나머지 구간 */
function complement(blocked: TimeSlot[], dayStart: number, dayEnd: number): [number, number][] {
  const sorted = blocked
    .map((s) => [Math.max(dayStart, toMin(s.start)), Math.min(dayEnd, toMin(s.end))] as [number, number])
    .filter(([s, e]) => s < e)
    .sort((a, b) => a[0] - b[0]);
  const free: [number, number][] = [];
  let cursor = dayStart;
  for (const [s, e] of sorted) {
    if (s > cursor) free.push([cursor, s]);
    cursor = Math.max(cursor, e);
  }
  if (cursor < dayEnd) free.push([cursor, dayEnd]);
  return free;
}

function isUnavailableOnly(p: ParsedPerson): boolean {
  return p.status === "confirmed" && p.slots.length > 0 && p.slots.every((s) => s.kind === "unavailable");
}

export function fillFromUnavailableOnly(
  people: ParsedPerson[],
  dayStart: string = DAY_START,
  dayEnd: string = DAY_END,
): { people: ParsedPerson[]; filledNames: string[] } {
  const groupDates = [...new Set(people.flatMap((p) => p.slots.map((s) => s.date)))].sort();
  const start = toMin(dayStart);
  const end = toMin(dayEnd);
  const filledNames: string[] = [];

  const next = people.map((p) => {
    if (!isUnavailableOnly(p)) return p;
    const added: TimeSlot[] = groupDates.flatMap((date) =>
      complement(
        p.slots.filter((s) => s.date === date),
        start,
        end,
      ).map(([s, e]) => ({ date, start: toHhMm(s), end: toHhMm(e), kind: "available" as const })),
    );
    if (added.length === 0) return p;
    filledNames.push(p.name);
    return { ...p, slots: [...p.slots, ...added] };
  });
  return { people: next, filledNames };
}
