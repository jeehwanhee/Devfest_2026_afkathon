import { describe, expect, it } from "vitest";
import { checkRateLimit } from "@/lib/rateLimit";

describe("checkRateLimit", () => {
  it("1분에 20회까지 허용하고 21번째는 막는다", () => {
    const key = `t-${Math.random()}`;
    const now = 1_000_000;
    for (let i = 0; i < 20; i++) expect(checkRateLimit(key, now).allowed).toBe(true);
    const blocked = checkRateLimit(key, now);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBe(60);
  });
  it("창이 지나면 다시 허용한다", () => {
    const key = `t-${Math.random()}`;
    for (let i = 0; i < 21; i++) checkRateLimit(key, 0);
    expect(checkRateLimit(key, 60_001).allowed).toBe(true);
  });
});
