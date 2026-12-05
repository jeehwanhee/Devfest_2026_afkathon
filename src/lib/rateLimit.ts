/** 인스턴스 메모리 기반 고정 창 레이트 리밋 (소유: jeehwanhee). 데모 규모용, 인스턴스 간 공유 안 됨 */
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 60; // 현장 실측 시 같은 와이파이(공인 IP 1개) 다수 사용 고려
const MAX_KEYS = 5_000;

const hits = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, now: number = Date.now()): { allowed: boolean; retryAfterSec: number } {
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    if (hits.size >= MAX_KEYS) hits.clear();
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= MAX_REQUESTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  hits.set(key, { ...entry, count: entry.count + 1 });
  return { allowed: true, retryAfterSec: 0 };
}

export function clientKey(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || "unknown";
}
