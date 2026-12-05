/**
 * 대조군: 범용 AI(Gemini)에 단톡 답장을 그대로 주고 "모두 가능한 시간"을 직접 물었을 때의 정답률
 * - 우리 서비스와 같은 모델 계열, 같은 기준일 정보 제공 (공정 비교), 코드 계산·근거 검증 없음
 * - 케이스당 3회 반복 → 정답률 + 같은 입력에 답이 바뀌는 비율(재현성)
 * 실행: GOOGLE_CLOUD_PROJECT=... npm run eval:baseline  (로컬 ADC 사용)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { GoogleGenAI } from "@google/genai";
import { describe, expect, it } from "vitest";
import { nextMonday, addDays, weekdayKo } from "@/lib/dates";
import { BASE_DATE, CASES } from "./cases";

const RUNS = 3;
const MODELS = ["gemini-3-flash-preview", "gemini-3-flash", "gemini-flash-latest", "gemini-2.5-flash"];
const ai = new GoogleGenAI({ vertexai: true, project: process.env.GOOGLE_CLOUD_PROJECT ?? "gdp-event-vr637f", location: "global" });

interface Answer { date: string; start: string; end: string; available: string[] }
const rows: { id: string; answers: string[]; correct: number }[] = [];
let usedModel = "";

function prompt(messages: string): string {
  const mon = nextMonday(BASE_DATE);
  return [
    `오늘은 ${BASE_DATE}(${weekdayKo(BASE_DATE)})이고, "다음 주"는 ${mon}(월)~${addDays(mon, 6)}(일)이야. 요일만 말하면 다음 주 날짜야.`,
    "아래 단톡방 답장을 보고, 가장 많은 사람이 참석할 수 있는 60분 이상 회의 시간 하나를 찾아줘. 같은 인원이면 더 이른 시간.",
    '답은 JSON 하나로만: {"date":"YYYY-MM-DD","start":"HH:MM","end":"HH:MM","available":["참석 가능한 사람 이름"]}',
    "",
    messages,
  ].join("\n");
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const failures: string[] = [];

async function ask(messages: string): Promise<Answer | null> {
  for (const model of usedModel ? [usedModel] : MODELS) {
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        await sleep(1_500);
        const res = await ai.models.generateContent({ model, contents: prompt(messages), config: { responseMimeType: "application/json" } });
        usedModel = model;
        return JSON.parse(res.text ?? "null") as Answer;
      } catch (e) {
        const msg = String(e);
        if (/404|NOT_FOUND|not found/i.test(msg)) break; // 다음 모델
        failures.push(msg.slice(0, 120));
        await sleep(5_000 * (attempt + 1)); // 429·일시 오류 → 대기 후 재시도
      }
    }
  }
  return null;
}

describe("대조군: 범용 AI 직접 질문", () => {
  for (const c of CASES) {
    it(c.id, async () => {
      const answers: string[] = [];
      let correct = 0;
      for (let i = 0; i < RUNS; i++) {
        const a = await ask(c.messages);
        const ok = !!a && a.date === c.expect.date && a.start === c.expect.start && a.available?.length === c.expect.available;
        if (ok) correct++;
        answers.push(a ? `${a.date} ${a.start}~${a.end} ${a.available?.length ?? "?"}명` : "응답 실패");
      }
      rows.push({ id: c.id, answers, correct });
    }, 600_000);
  }

  it("요약 → docs/EVAL_RESULTS.md 대조군 섹션", () => {
    const total = rows.length * RUNS;
    const correct = rows.reduce((a, r) => a + r.correct, 0);
    const allRight = rows.filter((r) => r.correct === RUNS).length;
    const unstable = rows.filter((r) => new Set(r.answers).size > 1).length;
    const section = [
      "## 대조군: 범용 AI 직접 질문 (자동 생성: `npm run eval:baseline`)",
      "",
      `- 측정 시각: ${new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })} · 모델: ${usedModel} (서비스와 같은 계열) · 케이스당 ${RUNS}회`,
      "- 방법: 같은 12건을 Gemini에 직접 붙여넣고 기준일·'다음 주' 정보까지 동일하게 준 뒤 \"가장 많은 사람이 참석할 수 있는 60분 회의 시간\"을 JSON으로 받음. 코드 계산·근거 줄 검증 없음. 채점 기준은 서비스와 동일(날짜·시작·인원)",
      `- **정답률 ${correct}/${total}** (서비스: 같은 케이스 배포 API 결과는 위 표) · 3회 모두 정답인 케이스 ${allRight}/${rows.length} · **같은 입력에 답이 달라진 케이스 ${unstable}/${rows.length}**`,
      "",
      "| 케이스 | 정답 횟수 | 1회 | 2회 | 3회 |",
      "| --- | --- | --- | --- | --- |",
      ...rows.map((r) => `| ${r.id} | ${r.correct}/${RUNS} | ${r.answers.join(" | ")} |`),
      "",
      `- API 오류 후 재시도 횟수: ${failures.length} · 최종 응답 실패: ${rows.reduce((a, r) => a + r.answers.filter((x) => x === "응답 실패").length, 0)}회 (응답 실패는 오답으로 계산)`,
      "",
    ].join("\n");
    const OUT = "docs/EVAL_RESULTS.md";
    const prev = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
    const at = prev.indexOf("## 대조군");
    const historyAt = prev.indexOf("## 개선 이력");
    const head = at >= 0 ? prev.slice(0, at) : historyAt >= 0 ? prev.slice(0, historyAt) : prev;
    const tail = historyAt >= 0 ? prev.slice(historyAt) : "";
    writeFileSync(OUT, `${head.trimEnd()}\n\n${section}\n${tail}`, "utf8");
    expect(rows.length).toBe(CASES.length);
  });
});
