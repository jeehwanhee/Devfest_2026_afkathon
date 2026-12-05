/**
 * POST /api/parse — 단톡 답장 → 사람별 가능 시간 (소유: jeehwanhee)
 * 실패해도 200 + source:"fallback" 으로 응답해 화면이 멈추지 않게 한다 (예시 입력일 때만 폴백 결과 사용).
 */
import { NextResponse } from "next/server";
import type { ParseResponse } from "@/lib/schema";
import { ParseRequestSchema, addNoReplyMembers, verifyPeople } from "@/lib/parseValidation";
import { isLlmConfigured, parseWithGemini } from "@/lib/gemini";
import { todayInSeoul } from "@/lib/dates";
import { checkRateLimit, clientKey } from "@/lib/rateLimit";
import { TEAM_PROJECT_PRESET, buildTeamProjectFallback } from "@/data/presets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_RANGE_DAYS = 7;

function splitLines(messages: string): string[] {
  return messages.replace(/\r\n/g, "\n").split("\n").map((l) => l.trimEnd()).filter((l) => l.trim().length > 0);
}

function isPresetInput(messages: string): boolean {
  return splitLines(messages).join("\n") === splitLines(TEAM_PROJECT_PRESET.messages).join("\n");
}

export async function POST(request: Request): Promise<NextResponse> {
  const limit = checkRateLimit(clientKey(request));
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `요청이 너무 많습니다. ${limit.retryAfterSec}초 후 다시 시도해 주세요.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "요청 형식이 올바르지 않습니다." }, { status: 400 });
  }

  const input = ParseRequestSchema.safeParse(body);
  if (!input.success) {
    const message = input.error.issues[0]?.message ?? "입력값을 확인해 주세요.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  // 기준일은 서버가 주입 (클라이언트 시계 불신, 단 명시 값은 허용)
  const baseDate = input.data.baseDate ?? todayInSeoul();
  const rangeDays = input.data.rangeDays ?? DEFAULT_RANGE_DAYS;
  const lines = splitLines(input.data.messages);
  const preset = isPresetInput(input.data.messages);

  const fallback = (reason: string): NextResponse => {
    if (!preset) {
      return NextResponse.json(
        { error: `AI 해석에 실패했습니다. 잠시 후 다시 시도해 주세요. (${reason})` },
        { status: 503 },
      );
    }
    const fb = buildTeamProjectFallback(baseDate, rangeDays);
    return NextResponse.json({ ...fb, warnings: [`예시 결과를 표시합니다: ${reason}`] } satisfies ParseResponse);
  };

  if (!isLlmConfigured()) return fallback("AI 키 미설정");

  try {
    const raw = await parseWithGemini(lines, baseDate, rangeDays);
    const { people, warnings } = verifyPeople(raw, lines.length);
    if (people.length === 0) return fallback("답장에서 사람을 찾지 못함");
    const response: ParseResponse = {
      people: addNoReplyMembers(people, input.data.members),
      baseDate,
      rangeDays,
      source: "llm",
      lines,
      warnings,
    };
    return NextResponse.json(response);
  } catch (error: unknown) {
    console.error("[api/parse] Gemini 실패", error);
    return fallback("AI 응답 지연 또는 형식 오류");
  }
}
