/**
 * 팀 공용 계약(Contract) — 팀플·스터디 일정 확정기
 * 소유: jeehwanhee. 다른 팀원은 읽기만 하고, 변경이 필요하면 sync/<닉네임>.md 에 요청.
 * 사양: docs/TOPIC_CANDIDATES.md §10
 *
 * 데이터 흐름
 *   InputPanel(텍스트) → POST /api/parse → ParseResponse.people
 *   → computeSchedule(people, opts) (클라이언트, 순수 함수) → ScheduleResult
 *   → ResultView 표시 → 사람별 해석 수정(onEditPerson) → computeSchedule 재실행 (LLM 재호출 없음)
 */

/** 'YYYY-MM-DD' */
export type IsoDate = string;
/** 'HH:MM' 24시간, 30분 단위 권장 */
export type HhMm = string;

export type SlotKind = "available" | "unavailable" | "conditional";

export interface TimeSlot {
  date: IsoDate;
  start: HhMm;
  end: HhMm;
  kind: SlotKind;
}

/** 사람별 해석 확신도 */
export type PersonStatus =
  | "confirmed" // 명확히 해석됨
  | "conditional" // "아마", "웬만하면" 등 조건부
  | "unparsed" // 해석 불가 ("아무 때나", "ㅇㅋ" 등 정보 없음)
  | "no_reply"; // 답장 없음

export interface ParsedPerson {
  name: string;
  status: PersonStatus;
  slots: TimeSlot[];
  /** 근거가 된 입력 줄 번호(1부터). 서버가 실존 여부를 검증한 값만 포함 */
  evidenceLines: number[];
  /** 해석 요약 (예: "화·목 18시 이후 가능") */
  summary: string;
}

/* ---------- API: POST /api/parse ---------- */

export interface ParseRequest {
  /** 단톡방 답장 원문 (줄 단위) */
  messages: string;
  /** 상대 날짜("다음 주 월") 해석 기준일. 미지정 시 서버가 오늘(Asia/Seoul) 주입 */
  baseDate?: IsoDate;
  /** 후보 기간(기본: baseDate부터 7일) */
  rangeDays?: number;
  /** 단톡방 전체 인원 이름 목록(미응답자 판정용, 선택) */
  members?: string[];
}

export interface ParseResponse {
  people: ParsedPerson[];
  baseDate: IsoDate;
  rangeDays: number;
  /** 'llm' = 실제 Gemini 결과, 'fallback' = 사전 검증된 예시 결과 (UI에 배지 표시 필수) */
  source: "llm" | "fallback";
  /** 입력 원문을 줄 단위로 분할한 것 (줄 번호 = index + 1) */
  lines: string[];
  warnings: string[];
}

/* ---------- 계산 엔진: src/lib/analyzer (wjdan6) ---------- */

export interface ScheduleOptions {
  /** 회의 최소 길이(분), 기본 60 */
  minMinutes?: number;
  /** 하루 탐색 시간대, 기본 09:00~23:00 */
  dayStart?: HhMm;
  dayEnd?: HhMm;
  /** 반환할 후보 수, 기본 3 */
  topK?: number;
  /**
   * 최소 참석 인원 — 확정 가능 + 조건부 가능 인원이 이 수 미만인 후보는 제외. 기본 1 (엔진)
   * 화면 기본값은 과반(ceil(전체/2)), page.tsx 가 계산해서 넘긴다.
   */
  minAttendees?: number;
}

/** 화면에서 사용자가 고르는 계산 조건 (page.tsx 가 상태 보유, 바꾸면 LLM 재호출 없이 즉시 재계산) */
export interface MeetingConditions {
  /** 회의 길이(분): 30 | 60 | 90 | 120 중 하나 (버튼), 기본 60 */
  minMinutes: number;
  /** 최소 참석 인원: 1 ~ total, 기본 과반 */
  minAttendees: number;
}

export const MEETING_LENGTH_CHOICES = [30, 60, 90, 120] as const;
export const DEFAULT_MEETING_MINUTES = 60;

export interface Candidate {
  date: IsoDate;
  start: HhMm;
  end: HhMm;
  /** 확정 가능 인원 */
  availableNames: string[];
  /** 조건부로 가능 */
  conditionalNames: string[];
  /** 불가 */
  unavailableNames: string[];
  /** 해석 불가 + 미응답 */
  unknownNames: string[];
  /** 판정 대상 전체 인원 수 */
  total: number;
}

export interface Conflict {
  name: string;
  /** 같은 사람의 서로 모순되는 답장 줄 번호 */
  lines: number[];
  reason: string;
}

export interface ScheduleResult {
  /** 정렬: 확정 가능 인원 desc → 조건부 포함 인원 desc → 이른 날짜 */
  candidates: Candidate[];
  unresolved: {
    noReply: string[];
    unparsed: string[];
    conditional: string[];
    conflicts: Conflict[];
  };
}

/** 계산 엔진 시그니처 (src/lib/analyzer/index.ts 에서 export) */
export type ComputeSchedule = (
  people: ParsedPerson[],
  opts?: ScheduleOptions,
) => ScheduleResult;

/* ---------- 컴포넌트 Props 계약 (app/page.tsx 가 조립) ---------- */

/** src/features/input/InputPanel.tsx — default export (Clobas0) */
export interface InputPanelProps {
  /** members: 단톡방 전체 인원(선택) — 답장 없는 사람 감지용 */
  onSubmit: (messages: string, members?: string[]) => void;
  loading: boolean;
  errorMessage?: string;
}

/** src/features/result/ResultView.tsx — default export (Gkadudcks) */
export interface ResultViewProps {
  parse: ParseResponse;
  result: ScheduleResult;
  /** 사람별 해석 수정 → page 가 people 교체 후 재계산 */
  onEditPerson: (updated: ParsedPerson) => void;
  /** 현재 적용된 조건 (카드 상단 "60분 · 4명 이상" 표시, 공지 문구에 길이 반영) */
  conditions?: MeetingConditions;
  /** 후보가 없을 때 [조건 완화] 버튼 → page 가 minAttendees 를 1 낮춤 */
  onRelaxConditions?: () => void;
}

/** src/features/options/ConditionsBar.tsx — default export (Clobas0) */
export interface ConditionsBarProps {
  value: MeetingConditions;
  /** 판정 대상 전체 인원 (최소 인원 입력 상한) */
  total: number;
  onChange: (next: MeetingConditions) => void;
}

/** 공지/리마인드 문구 (src/features/result 내부 템플릿 함수, 코드 생성) */
export interface AnnouncementInput {
  candidate: Candidate;
  title?: string; // 기본 "팀플 회의"
}
