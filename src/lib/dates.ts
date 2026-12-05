/** 날짜 유틸 (Asia/Seoul 기준, 'YYYY-MM-DD' 문자열만 다룸) */
import type { IsoDate } from "./schema";

const WEEKDAYS_KO = ["일", "월", "화", "수", "목", "금", "토"] as const;

export function todayInSeoul(now: Date = new Date()): IsoDate {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(now);
}

function toUtcDate(date: IsoDate): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const dt = toUtcDate(date);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/** 0=일 … 6=토 */
export function weekdayIndex(date: IsoDate): number {
  return toUtcDate(date).getUTCDay();
}

export function weekdayKo(date: IsoDate): string {
  return WEEKDAYS_KO[weekdayIndex(date)];
}

/** baseDate 이후 처음 오는 월요일 ("다음 주" 시작). baseDate 가 월요일이어도 7일 뒤 */
export function nextMonday(baseDate: IsoDate): IsoDate {
  const dow = weekdayIndex(baseDate);
  const diff = ((8 - dow) % 7) || 7;
  return addDays(baseDate, diff);
}

/** "12/10(목)" 형식 */
export function formatShort(date: IsoDate): string {
  const [, m, d] = date.split("-").map(Number);
  return `${m}/${d}(${weekdayKo(date)})`;
}

export function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toUtcDate(value).getTime());
}
