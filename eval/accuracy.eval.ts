/**
 * 실제 배포 API(Gemini 해석) + 계산 엔진으로 정답 세트 채점 → 기획안 C4 정확도 근거
 * 실행: npm run eval   (EVAL_URL 로 대상 변경 가능)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { computeSchedule } from "@/lib/analyzer";
import type { ParseResponse } from "@/lib/schema";
import { BASE_DATE, CASES } from "./cases";

const BASE_URL = process.env.EVAL_URL ?? "https://schedule-finder-188281510231.asia-northeast3.run.app";
const GAP_MS = 3_500;
const results: { id: string; ok: boolean; source: string; got: string; expected: string; ms: number }[] = [];

describe("정확도 평가 (실제 AI 해석)", () => {
  for (const c of CASES) {
    it(c.id, async () => {
      await new Promise((r) => setTimeout(r, GAP_MS)); // 레이트 리밋(분당 20회) 회피
      const t0 = Date.now();
      const res = await fetch(`${BASE_URL}/api/parse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: c.messages, baseDate: BASE_DATE, members: c.members }),
      });
      const ms = Date.now() - t0;
      expect(res.status, `HTTP ${res.status}`).toBe(200);
      const data = (await res.json()) as ParseResponse;
      const top = computeSchedule(data.people).candidates[0];
      const got = top ? `${top.date} ${top.start}~${top.end} ${top.availableNames.length}/${top.total}` : "후보 없음";
      const ok =
        !!top && top.date === c.expect.date && top.start === c.expect.start && top.availableNames.length === c.expect.available;
      results.push({ id: c.id, ok, source: data.source, got, expected: `${c.expect.date} ${c.expect.start}~ ${c.expect.available}명`, ms });
    }, 60_000);
  }

  it("요약 → docs/EVAL_RESULTS.md", () => {
    const pass = results.filter((r) => r.ok).length;
    const llm = results.filter((r) => r.source === "llm").length;
    const avg = Math.round(results.reduce((a, r) => a + r.ms, 0) / Math.max(1, results.length));
    const rows = results.map((r) => `| ${r.id} | ${r.expected} | ${r.got} | ${r.ok ? "✅" : "❌"} | ${r.source} | ${(r.ms / 1000).toFixed(1)}초 |`);
    const md = [
      "# 정확도 평가 결과 (자동 생성: `npm run eval`)",
      "",
      `- 측정 시각: ${new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })} · 대상: ${BASE_URL}`,
      `- 방법: 정답을 미리 정한 단톡 답장 ${results.length}건을 배포 API(Gemini 해석 + 근거 줄 검증)에 넣고, 계산 엔진 1순위의 **날짜·시작 시각·가능 인원**이 정답과 모두 같으면 정답 처리. 기준일 ${BASE_DATE}(토) 고정`,
      `- **1순위 정답률 ${pass}/${results.length}** · 실제 AI 응답 ${llm}/${results.length} · 평균 응답 ${(avg / 1000).toFixed(1)}초`,
      "",
      "| 케이스 | 정답 | 결과 | 판정 | 출처 | 응답 |",
      "| --- | --- | --- | --- | --- | --- |",
      ...rows,
      "",
      "> 케이스 정의: `eval/cases.ts`. 오답 케이스는 화면의 사람별 해석 수정으로 바로잡을 수 있다(근거 줄 표시 → 수정 → 즉시 재계산).",
      "",
    ].join("\n");
    const OUT = "docs/EVAL_RESULTS.md";
    const prev = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
    // 대조군·개선 이력 섹션은 보존 (가장 먼저 나오는 쪽부터 끝까지)
    const keep = ["## 대조군", "## 개선 이력"].map((h) => prev.indexOf(h)).filter((i) => i >= 0);
    const historyAt = keep.length ? Math.min(...keep) : -1;
    const history = historyAt >= 0 ? `\n${prev.slice(historyAt)}` : "";
    writeFileSync(OUT, md + history, "utf8"); // 수기 개선 이력은 보존
    expect(results.length).toBe(CASES.length);
  });
});
