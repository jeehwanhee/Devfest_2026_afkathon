/**
 * Gemini 호출 래퍼 (소유: jeehwanhee)
 * - GEMINI_API_KEY 또는 Vertex AI(GOOGLE_CLOUD_PROJECT + ADC) 중 설정된 쪽 사용
 * - thinkingBudget 0, 타임아웃 15초, 1회 재시도
 */
import { GoogleGenAI, ThinkingLevel, Type, type ThinkingConfig } from "@google/genai";
import { LlmOutputSchema } from "./parseValidation";
import type { IsoDate, ParsedPerson } from "./schema";
import { addDays, nextMonday, weekdayKo } from "./dates";

const TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 2;
/** 앞에서부터 시도, 404(모델 없음)이면 다음 모델로. GEMINI_MODEL 로 덮어쓰기 가능(쉼표 구분) */
const DEFAULT_MODELS =
  "gemini-3.5-flash,gemini-3.5-flash-lite,gemini-3-flash-preview,gemini-3-flash,gemini-flash-latest,gemini-2.5-flash";

/** 동작 확인된 모델을 기억해 다음 요청부터 바로 사용 */
let workingModel: string | null = null;

function modelCandidates(): string[] {
  const list = (process.env.GEMINI_MODEL || DEFAULT_MODELS).split(",").map((m) => m.trim()).filter(Boolean);
  return workingModel ? [workingModel, ...list.filter((m) => m !== workingModel)] : list;
}

function thinkingFor(model: string): ThinkingConfig {
  // Gemini 3 계열은 thinkingLevel, 2.5 계열은 thinkingBudget 0 으로 지연 최소화
  return model.startsWith("gemini-3") ? { thinkingLevel: ThinkingLevel.MINIMAL } : { thinkingBudget: 0 };
}

function isModelNotFound(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return /404|NOT_FOUND|was not found/.test(msg);
}

let client: GoogleGenAI | null | undefined;

function getClient(): GoogleGenAI | null {
  if (client !== undefined) return client;
  const apiKey = process.env.GEMINI_API_KEY;
  const project = process.env.GOOGLE_CLOUD_PROJECT;
  if (apiKey) client = new GoogleGenAI({ apiKey });
  else if (project)
    client = new GoogleGenAI({ vertexai: true, project, location: process.env.GOOGLE_CLOUD_LOCATION ?? "us-central1" });
  else client = null;
  return client;
}

export function isLlmConfigured(): boolean {
  return getClient() !== null;
}

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    people: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          status: { type: Type.STRING, enum: ["confirmed", "conditional", "unparsed", "no_reply"] },
          slots: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                date: { type: Type.STRING },
                start: { type: Type.STRING },
                end: { type: Type.STRING },
                kind: { type: Type.STRING, enum: ["available", "unavailable", "conditional"] },
              },
              required: ["date", "start", "end", "kind"],
            },
          },
          evidenceLines: { type: Type.ARRAY, items: { type: Type.INTEGER } },
          summary: { type: Type.STRING },
        },
        required: ["name", "status", "slots", "evidenceLines", "summary"],
      },
    },
  },
  required: ["people"],
};

function calendarTable(baseDate: IsoDate, rangeDays: number): string {
  const days = Array.from({ length: rangeDays + 9 }, (_, i) => addDays(baseDate, i));
  return days.map((d) => `${d}(${weekdayKo(d)})`).join(", ");
}

export function buildPrompt(lines: string[], baseDate: IsoDate, rangeDays: number): string {
  const numbered = lines.map((l, i) => `L${String(i + 1).padStart(3, "0")}: ${l}`).join("\n");
  return [
    "너는 팀플·스터디 단톡방 답장에서 사람별 회의 가능 시간을 추출하는 파서다. 계산이나 추천은 하지 말고 해석만 한다.",
    `오늘(기준일): ${baseDate}(${weekdayKo(baseDate)}). "다음 주"는 ${nextMonday(baseDate)}(월)부터 7일이다. 요일만 말하면(예: '토요일', '화목') 반드시 '다음 주'(${nextMonday(baseDate)}~${addDays(nextMonday(baseDate), 6)}) 안의 날짜로 바꾼다. 오늘·이번 주 날짜는 답장 또는 대화의 질문 줄에 '오늘', '이번 주', '내일'이 있고 '다음 주' 언급이 없을 때, 또는 구체 날짜가 있을 때만 쓴다. 기준일보다 과거 날짜는 절대 쓰지 않는다.`,
    `날짜 달력: ${calendarTable(baseDate, rangeDays)}`,
    "규칙:",
    "- 한 사람당 객체 1개. 이름은 '이름: 내용' 형식에서 추출. 질문만 한 사람(예: 팀장의 공지)은 제외.",
    "- '저녁'은 18:00~23:00, '오전' 09:00~12:00, '오후' 12:00~18:00, '밤 N시 전까지'는 end=N시. 시간은 HH:MM 24시간.",
    "- 오전·아침·점심·수업 같은 표시 없이 '1~6시'는 오후(13:00~18:00)로 본다. '7~11시'는 '저녁·밤' 표시가 있거나 같은 단톡의 다른 답장이 저녁 시간이면 저녁(19:00~23:00)으로 본다. 예: '8시부터 10시' → 20:00~22:00, '10시까지 가능, 8시부터' → 20:00~22:00.",
    "- '안 돼/불가'는 kind=unavailable, '아마/웬만하면/될 듯/피하고 싶어'는 kind=conditional, 확실한 가능은 available.",
    "- '나머지/다 괜찮아'는 다음 주 해당 요일들을 구체 날짜로 펼친다.",
    "- 조건부 표현이 하나라도 있으면 status=conditional, 정보가 없으면(ㅇㅋ, 아무때나 등) status=unparsed 와 slots=[].",
    "- evidenceLines 에는 그 사람 해석의 근거가 된 줄 번호(정수, L 뒤 숫자)를 반드시 넣는다.",
    "- summary 는 20자 내외 한국어 요약(예: '화·목 19시 이후 가능').",
    "",
    "답장:",
    numbered,
  ].join("\n");
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Gemini 응답이 ${ms / 1000}초를 넘었습니다.`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export async function parseWithGemini(lines: string[], baseDate: IsoDate, rangeDays: number): Promise<ParsedPerson[]> {
  const ai = getClient();
  if (!ai) throw new Error("LLM 미설정");
  const prompt = buildPrompt(lines, baseDate, rangeDays);

  let lastError: unknown;
  for (const model of modelCandidates()) {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        const res = await withTimeout(
          ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              temperature: 0,
              responseMimeType: "application/json",
              responseSchema: RESPONSE_SCHEMA,
              thinkingConfig: thinkingFor(model),
            },
          }),
          TIMEOUT_MS,
        );
        const parsed = LlmOutputSchema.parse(JSON.parse(res.text ?? ""));
        workingModel = model;
        return parsed.people;
      } catch (error: unknown) {
        lastError = error;
        if (isModelNotFound(error)) break; // 다음 모델로
      }
    }
    if (!isModelNotFound(lastError)) break; // 모델은 있는데 실패 → 더 바꿔도 의미 없음
  }
  throw lastError instanceof Error ? lastError : new Error("Gemini 호출 실패");
}
