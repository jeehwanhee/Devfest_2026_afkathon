/** 결과 화면용 날짜·시간·근거 줄 포맷팅 헬퍼 (순수 함수) — 소유: Gkadudcks */
import type { IsoDate, ParsedPerson, PersonStatus, SlotKind, TimeSlot } from "@/lib/schema";
import { addDays, formatShort, isIsoDate, nextMonday } from "@/lib/dates";

export const STATUS_META: Record<
  PersonStatus,
  { label: string; tone: "ok" | "warn" | "bad" | "neutral" }
> = {
  confirmed: { label: "확정 해석", tone: "ok" },
  conditional: { label: "조건부", tone: "warn" },
  unparsed: { label: "해석 불가", tone: "bad" },
  no_reply: { label: "답장 없음", tone: "neutral" },
};

export const SLOT_KIND_META: Record<
  SlotKind,
  { label: string; shortLabel: string; tone: "ok" | "warn" | "bad" }
> = {
  available: { label: "가능", shortLabel: "가능", tone: "ok" },
  conditional: { label: "조건부 가능", shortLabel: "조건부", tone: "warn" },
  unavailable: { label: "불가", shortLabel: "불가", tone: "bad" },
};

export function formatLineNumber(lineNumber: number): string {
  return `L${String(lineNumber).padStart(3, "0")}`;
}

export interface ResolvedEvidence {
  lineNumber: number;
  tag: string;
  text: string | null;
  valid: boolean;
}

export function resolveEvidenceLines(lineNumbers: number[], lines: string[]): ResolvedEvidence[] {
  const uniqueSorted = [...new Set(lineNumbers)].sort((a, b) => a - b);
  return uniqueSorted.map((lineNumber) => {
    const valid = Number.isInteger(lineNumber) && lineNumber >= 1 && lineNumber <= lines.length;
    return {
      lineNumber,
      tag: formatLineNumber(lineNumber),
      text: valid ? lines[lineNumber - 1] : null,
      valid,
    };
  });
}

export function isValidHhMm(value: string): boolean {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value) || value === "24:00";
}

export function hhMmToMinutes(value: string): number | null {
  if (!isValidHhMm(value)) return null;
  if (value === "24:00") return 24 * 60;
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
}

export function formatMeetingDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins}분`;
  if (mins === 0) return `${hours}시간`;
  return `${hours}시간 ${mins}분`;
}

export function normalizeHhMm(raw: string): string {
  const trimmed = raw.trim();
  const singleHour = /^(\d):([0-5]\d)$/.exec(trimmed);
  if (singleHour) return `0${singleHour[1]}:${singleHour[2]}`;
  const hourOnly = /^(\d{1,2})$/.exec(trimmed);
  if (hourOnly) {
    const h = Number(hourOnly[1]);
    if (h >= 0 && h <= 24) return `${String(h).padStart(2, "0")}:00`;
  }
  return trimmed;
}

export function compareTimeSlots(a: TimeSlot, b: TimeSlot): number {
  return a.date.localeCompare(b.date) || a.start.localeCompare(b.start) || a.end.localeCompare(b.end);
}

export function formatSlotRange(slot: TimeSlot): string {
  const dateLabel = isIsoDate(slot.date) ? formatShort(slot.date) : slot.date;
  return `${dateLabel} ${slot.start}~${slot.end}`;
}

/**
 * 인라인 수정 시 빠르게 선택할 날짜 목록(최대 7~10개) 생성.
 * 실제 파싱된 슬롯이 있는 주간 날짜를 우선 포함하고, 없으면 baseDate 기준 다음 주 월~일 제공.
 */
export function buildEditableDates(
  baseDate: IsoDate,
  rangeDays: number,
  people: ParsedPerson[],
): IsoDate[] {
  const slotDates = new Set<IsoDate>();
  for (const person of people) {
    for (const slot of person.slots) {
      if (isIsoDate(slot.date)) slotDates.add(slot.date);
    }
  }

  const dates = new Set<IsoDate>(slotDates);
  const safeDays = Math.min(Math.max(rangeDays || 7, 1), 10);

  if (slotDates.size === 0 && isIsoDate(baseDate)) {
    const mon = nextMonday(baseDate);
    for (let i = 0; i < 7; i += 1) dates.add(addDays(mon, i));
  } else if (slotDates.size < 7 && isIsoDate(baseDate)) {
    const earliest = [...slotDates].sort()[0] ?? baseDate;
    for (let i = 0; i < safeDays && dates.size < 7; i += 1) {
      dates.add(addDays(earliest, i));
    }
  }

  return [...dates].sort().slice(0, 10);
}

export function summarizeSlots(slots: TimeSlot[], status: PersonStatus): string {
  if (status === "no_reply") return "답장 없음";
  if (status === "unparsed") return "구체적 시간 정보 없음";
  if (slots.length === 0) return "등록된 시간대 없음";

  const sorted = [...slots].sort(compareTimeSlots);
  const preview = sorted
    .slice(0, 3)
    .map((s) => `${formatSlotRange(s)}(${SLOT_KIND_META[s.kind].shortLabel})`)
    .join(", ");
  return sorted.length > 3 ? `${preview} 외 ${sorted.length - 3}건` : preview;
}

export interface MeetingSlot {
  start: string;
  end: string;
  /** 가능 구간이 회의 길이보다 길 때, 늦게 시작할 수 있는 마지막 시각 (같으면 null) */
  latestStart: string | null;
}

function minutesToHhMm(total: number): string {
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** 가능 구간(start~end) 안에서 회의 길이(minMinutes)만큼의 추천 회의 시간 */
export function describeMeetingSlot(start: string, end: string, minMinutes: number): MeetingSlot | null {
  const s = hhMmToMinutes(start);
  const e = hhMmToMinutes(end);
  if (s === null || e === null || !(minMinutes > 0) || e - s < minMinutes) return null;
  const latest = e - minMinutes;
  return { start, end: minutesToHhMm(s + minMinutes), latestStart: latest > s ? minutesToHhMm(latest) : null };
}
