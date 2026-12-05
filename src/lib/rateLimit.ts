/**
 * 인스턴스 메모리 기반 고정 창 레이트 리밋 (소유: jeehwanhee).
 * 서버리스 인스턴스끼리는 공유되지 않으므로 "최선 노력" 제한이다. 전역 보장이 필요하면 Redis/KV로 교체.
 */
const MAX_KEYS = 5_000;
const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/** /api/parse 전체 요청: IP당 분당 */
const MAX_REQUESTS = 60;
/** 실제 Gemini 호출: IP당 분당·일당 (무료 API 한도 보호) */
export const AI_PER_MINUTE = 5;
export const AI_PER_DAY = 30;

export interface LimitResult {
  allowed: boolean;
  retryAfterSec: number;
}

type Window = Map<string, { count: number; resetAt: number }>;

function remainingSec(resetAt: number, now: number): number {
  return Math.ceil((resetAt - now) / 1000);
}

/** 창 안 횟수가 max 미만이면 true (소모하지 않음) */
function peek(store: Window, key: string, max: number, now: number): LimitResult {
  const entry = store.get(key);
  if (!entry || entry.resetAt <= now || entry.count < max) return { allowed: true, retryAfterSec: 0 };
  return { allowed: false, retryAfterSec: remainingSec(entry.resetAt, now) };
}

function consume(store: Window, key: string, windowMs: number, now: number): void {
  const entry = store.get(key);
  if (!entry || entry.resetAt <= now) {
    if (store.size >= MAX_KEYS) store.clear();
    store.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  store.set(key, { ...entry, count: entry.count + 1 });
}

/** 여러 창을 모두 통과할 때만 허용하고, 허용된 경우에만 모든 창에 1회 기록 */
function checkAll(rules: { store: Window; max: number; windowMs: number }[], key: string, now: number): LimitResult {
  const blocked = rules
    .map((r) => peek(r.store, key, r.max, now))
    .filter((r) => !r.allowed)
    .sort((a, b) => b.retryAfterSec - a.retryAfterSec)[0];
  if (blocked) return blocked;
  rules.forEach((r) => consume(r.store, key, r.windowMs, now));
  return { allowed: true, retryAfterSec: 0 };
}

const requestHits: Window = new Map();
const aiMinuteHits: Window = new Map();
const aiDayHits: Window = new Map();

export function checkRateLimit(key: string, now: number = Date.now()): LimitResult {
  return checkAll([{ store: requestHits, max: MAX_REQUESTS, windowMs: MINUTE_MS }], key, now);
}

/** Gemini를 실제로 부르기 직전에만 호출 (예시·단서 없는 입력은 세지 않음) */
export function checkAiQuota(key: string, now: number = Date.now()): LimitResult {
  return checkAll(
    [
      { store: aiMinuteHits, max: AI_PER_MINUTE, windowMs: MINUTE_MS },
      { store: aiDayHits, max: AI_PER_DAY, windowMs: DAY_MS },
    ],
    key,
    now,
  );
}

export function clientKey(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** 남은 시간을 사람이 읽는 문구로 (예: 45초, 3분, 2시간) */
export function formatRetryAfter(sec: number): string {
  if (sec < 60) return `${sec}초`;
  if (sec < 3600) return `${Math.ceil(sec / 60)}분`;
  return `${Math.ceil(sec / 3600)}시간`;
}
