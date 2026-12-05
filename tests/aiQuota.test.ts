import { describe, expect, it } from "vitest";
import { AI_PER_DAY, AI_PER_MINUTE, checkAiQuota } from "@/lib/rateLimit";

const key = () => `ai-${Math.random()}`;

describe("checkAiQuota (IP당 AI 호출 제한)", () => {
  it(`1분에 ${AI_PER_MINUTE}회까지 허용하고 다음 호출은 막는다`, () => {
    const k = key();
    for (let i = 0; i < AI_PER_MINUTE; i++) expect(checkAiQuota(k, 0).allowed).toBe(true);
    const blocked = checkAiQuota(k, 0);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBe(60);
  });

  it("1분이 지나면 다시 허용한다", () => {
    const k = key();
    for (let i = 0; i <= AI_PER_MINUTE; i++) checkAiQuota(k, 0);
    expect(checkAiQuota(k, 60_001).allowed).toBe(true);
  });

  it(`하루 ${AI_PER_DAY}회를 넘으면 분 제한과 별개로 막는다`, () => {
    const k = key();
    let t = 0;
    for (let i = 0; i < AI_PER_DAY; i++) {
      expect(checkAiQuota(k, t).allowed).toBe(true);
      t += 61_000; // 분 제한에 걸리지 않게 간격을 둔다
    }
    const blocked = checkAiQuota(k, t);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(60);
  });

  it("막힌 호출은 일일 횟수를 소모하지 않는다", () => {
    const k = key();
    for (let i = 0; i < AI_PER_MINUTE + 5; i++) checkAiQuota(k, 0);
    let t = 61_000;
    let allowed = 0;
    for (let i = 0; i < AI_PER_DAY; i++) {
      if (checkAiQuota(k, t).allowed) allowed++;
      t += 61_000;
    }
    expect(allowed).toBe(AI_PER_DAY - AI_PER_MINUTE);
  });

  it("IP마다 따로 센다", () => {
    const a = key();
    const b = key();
    for (let i = 0; i <= AI_PER_MINUTE; i++) checkAiQuota(a, 0);
    expect(checkAiQuota(b, 0).allowed).toBe(true);
  });
});
