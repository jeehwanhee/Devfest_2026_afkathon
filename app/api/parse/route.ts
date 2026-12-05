/**
 * POST /api/parse — 단톡 답장 → 사람별 가능 시간 (소유: jeehwanhee)
 * 실패해도 200 + source:"fallback" 으로 응답해 화면이 멈추지 않게 한다 (예시 입력일 때만 폴백 결과 사용).
 */
import { NextResponse } from "next/server";
import type { ParseResponse } from "@/lib/schema";
import { ParseRequestSchema, addNoReplyMembers, verifyPeople } from "@/lib/parseValidation";
import { isLlmConfigured, parseWithGemini } from "@/lib/gemini";
import { todayInSeoul } from "@/lib/dates";
import { checkAiQuota, checkRateLimit, clientKey, formatRetryAfter } from "@/lib/rateLimit";
import { findPreset } from "@/data/samples/presets";
import { fillFromUnavailableOnly } from "@/lib/unavailableOnly";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_RANGE_DAYS = 7;
const NO_TIMES_MESSAGE =
  "답장에서 날짜·시간을 찾지 못했어요. 예) '민지: 화목 저녁 7시 이후'처럼 이름과 가능한 시간이 들어간 답장을 붙여넣어 주세요.";
/** 시간·요일 단서가 전혀 없으면 AI 호출 없이 안내 (짧은 잡담·'ㅋ' 등) */
const TIME_HINT = /\d|[월화수목금토일]|오전|오후|저녁|밤|아침|점심|새벽|아무|다\s*(돼|됨|괜찮)|언제|mon|tue|wed|thu|fri|sat|sun|am|pm|evening|morning/i;

function splitLines(messages: string): string[] {
  return messages.replace(/\r\n/g, "\n").split("\n").map((l) => l.trimEnd()).filter((l) => l.trim().length > 0);
}

export async function POST(request: Request): Promise<NextResponse> {
  const ip = clientKey(request);
  const limit = checkRateLimit(ip);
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
  const preset = findPreset(input.data.messages);
  const members = input.data.members ?? preset?.members;

  const fallback = (reason: string): NextResponse => {
    if (!preset) {
      return NextResponse.json(
        { error: `AI 해석에 실패했습니다. 잠시 후 다시 시도해 주세요. (${reason})` },
        { status: 503 },
      );
    }
    const fb = preset.buildFallback(baseDate, rangeDays);
    return NextResponse.json({ ...fb, warnings: [`예시 결과를 표시합니다: ${reason}`] } satisfies ParseResponse);
  };

  // 단서 없는 입력은 200 + 안내 (브라우저에 네트워크 오류를 남기지 않음)
  const noTimes = (): NextResponse =>
    NextResponse.json({ people: [], baseDate, rangeDays, source: "llm", lines, warnings: [NO_TIMES_MESSAGE] } satisfies ParseResponse);
  if (!preset && !TIME_HINT.test(input.data.messages)) return noTimes();

  if (!isLlmConfigured()) return fallback("AI 키 미설정");
  // IP당 AI 호출 제한 (무료 API 한도 보호). 예시 입력은 폴백 결과로 계속 체험 가능
  const quota = checkAiQuota(ip);
  if (!quota.allowed) {
    if (preset) return fallback("AI 호출 한도 초과");
    return NextResponse.json(
      { error: `AI 해석 사용 한도를 넘었습니다. ${formatRetryAfter(quota.retryAfterSec)} 후 다시 시도해 주세요.` },
      { status: 429, headers: { "Retry-After": String(quota.retryAfterSec) } },
    );
  }

  try {
    const raw = await parseWithGemini(lines, baseDate, rangeDays);
    const verified = verifyPeople(raw, lines.length, baseDate, lines);
    // "불가: 화 11~15" 처럼 불가만 적은 사람 → 언급된 날짜의 나머지 시간을 가능으로 (화면에 근거 표시)
    const { people, filledNames } = fillFromUnavailableOnly(verified.people);
    const warnings = filledNames.length
      ? [...verified.warnings, `불가 시간만 적은 ${filledNames.length}명(${filledNames.join(", ")})은 적지 않은 시간(09:00~23:00)을 가능으로 계산했습니다. 다르면 '해석 수정'에서 고칠 수 있어요.`]
      : verified.warnings;
    if (people.length === 0) return preset ? fallback("답장에서 사람을 찾지 못함") : noTimes();
    const response: ParseResponse = {
      people: addNoReplyMembers(people, members),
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
