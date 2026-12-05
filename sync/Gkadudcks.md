DONE: 17:21 주간 응답 요약 표 가능 시간 초록색 강조 스타일 적용 및 로컬 E2E 8/8 통과 — 제출 준비 완료

# Gkadudcks — 작업 현황

## 현재 작업 중 (LOCK — 다른 AI 수정 금지)
- (없음)

## 작업 예정 (Next)
- `origin/main`의 규칙·할 일·배포 E2E·20분 미활동 여부 지속 모니터링 및 버그/피드백 발생 시 즉시 대응 (UI 동결 유지)

## 완료됨 & 연동 정보 (Exports / API / Files)
- [docs/TOPIC_CANDIDATES.md](../docs/TOPIC_CANDIDATES.md): 후보 J(`수강신청 시간표 추천 서비스`)·후보 L(`공부·면접 이해 착각 탐지기`) 추가 반영, 테스트 파일 삭제
- **결과 화면 & C4 신뢰성·인라인 수정 UI 구현 완료**:
  - [src/features/result/ResultView.tsx](../src/features/result/ResultView.tsx) (`default export`, `ResultViewProps` 전체 계약 반영):
    - 상단 `AI 해석 + 코드 계산` / 폴백 배지 + 한 줄 아키텍처 설명 + **`conditions` 배지(`30분/1시간/1시간 30분/2시간 · N명 이상`)** 표시
    - 추천 시간 Top 3 세로 카드 (`"N명 중 M명 가능"`, 확정/조건부/불가/`unknownNames` 배지, 사람별 `[Lxxx]` 원문 근거, `[공지 문구 복사]` + `"복사됨"` 표시)
    - **후보 0개 빈 상태**: `"N명 이상 모이는 시간이 없어요"` 안내 + **`[조건 완화]` 버튼(`onRelaxConditions`, 최소 인원 1명 이하 시 비표시해 무반응 버튼 방지)**
    - 회의 제목 입력(`<input placeholder="회의 제목 입력 (기본: 팀플 회의)">`), 접이식 원문 대조(`TranscriptDrawer`) & 주간 요약 표(`WeeklySummaryDrawer`)
  - [src/features/result/CandidateCard.tsx](../src/features/result/CandidateCard.tsx) & [src/features/result/announcement.ts](../src/features/result/announcement.ts):
    - `buildAnnouncement({ candidate, title }, { shareUrl, minMinutes })`: 기존 시그니처 호환 + **선택된 회의 길이(`30분/1시간/1시간 30분/2시간`)** 및 하단 서비스 링크(B4 바이럴) 반영, 조건/제목 변경 시 이전 `"복사됨"` 상태 자동 초기화
    - `buildRemindMessage(...)`: 미응답·해석불가·조건부·상충 인원 리마인드 문구 생성
  - [src/features/result/UnresolvedPanel.tsx](../src/features/result/UnresolvedPanel.tsx): `conflicts`(상충 사유 + 근거 줄 `[Lxxx]`), `noReply`, `unparsed`, `conditional` 분리 표시 + 항목별 바로 `[해석 수정]` 이동 + `[확인 리마인드 복사]`
  - [src/features/result/PersonEditorList.tsx](../src/features/result/PersonEditorList.tsx): `<select>` 미사용, 상태/날짜/시간 프리셋 칩 + `전체 기간 가능(09~23시)` 원클릭 + `placeholder` 입력 → `onEditPerson` 즉시 재계산
  - [src/features/result/formatters.ts](../src/features/result/formatters.ts) (`formatMeetingDuration`, `hhMmToMinutes` 등), [src/features/result/ResultView.module.css](../src/features/result/ResultView.module.css) (모바일 375px/390px 줄바꿈·풀폭 버튼), [src/components/ui/Badge.tsx](../src/components/ui/Badge.tsx), [src/components/ui/CopyButton.tsx](../src/components/ui/CopyButton.tsx)
  - 단위·통합 테스트: [src/features/result/resultHelpers.test.ts](../src/features/result/resultHelpers.test.ts) (8건), [src/features/result/resultIntegration.test.ts](../src/features/result/resultIntegration.test.ts) (4건)
- **검증 및 브라우저 점검 기록 (`docs/AGENT_WORKFLOW.md` §7 준수)**:
  - 정적/단위/빌드: `npm run typecheck` 통과, `npm test` **7개 파일 47/47 통과**, `npm run build` 통과
  - 로컬 프로덕션 서버(`http://127.0.0.1:3197`, 응답 출처 `fallback`) 기준 `npm.cmd run test:e2e` **3/3 통과** (데스크톱 Core flow 3단계 완주 2.0초, `[공지 문구 복사]` 15번째/총 28개, `placeholder` 누락 0, `<select>` 0, 콘솔·HTTP 에러 0, 모바일 390px 가로 넘침 0px, 회의 길이 2시간 → 1순위 목 19:00~21:00 유지)
  - 로컬 Edge **375px 모바일** C4·조건 연동 실측(`알고리즘 스터디 5명`, 응답 출처 `fallback`): `2시간` + `전원(5명)` → `"5명 이상 모이는 시간이 없어요"` + `[조건 완화]` 클릭 → `2시간 · 4명 이상` 즉시 갱신 → `예린 해석 수정` + `전체 기간 가능` 반영 → `5명 중 4명 가능` 갱신 및 공지 문구 회의 길이 반영 확인 (`/api/parse` 호출 총 1회, 가로 넘침 0px, 콘솔 에러 0건)
- **기획안·슬라이드 ↔ 실제 화면 문구·기능 1:1 대조표 완료** (`Clobas0` 20분 이상 미활동으로 [SCORE_STRATEGY.md](../docs/SCORE_STRATEGY.md) §3 작업 인수):
  - [docs/COPY_AUDIT.md](../docs/COPY_AUDIT.md): Core flow 3단계 8개 항목 100% 일치 확인, 기능 목록 ↔ 실제 구현·배포 대조(미구현 기능 0건), D 방어 금칙어 스캔 0건
- **최종 배포 URL 실검증 완료 ([SUBMISSION_DRAFT.md](../docs/SUBMISSION_DRAFT.md) 마감 역할 수행)**:
  - 대상 URL: `https://schedule-finder-188281510231.asia-northeast3.run.app` (응답 출처 `llm` 실제 Gemini)
  - `npm.cmd run test:e2e` **6/6 통과 (23.6초)**: Core flow 3단계 6.0초(`[공지 문구 복사]` 15번째/총 28개, 콘솔·HTTP 에러 0), 민지 목요일 불가 수정 → AI 재호출 없이 6/6→5/6 즉시 재계산, 모바일 390px 가로 넘침 0px, 서연·지훈 조건부 분리 표시, 2시간 조건 유지, 스터디 전원(5명) 빈 결과 → `[조건 완화]` 복구 전부 통과
  - **375px 모바일** 실제 배포 URL 추가 점검: `1시간 · 3명 이상` 조건 배지, `[L002]` 원문 근거, `[공지 문구 복사]`(회의 길이+공유 링크 포함), `[확인 리마인드 복사]`, 민지 목요일 불가 수정 후 `6명 중 5명 가능` 즉시 재계산 확인 (`/api/parse` 1회, `source: "llm"`, 가로 넘침 0px, 콘솔·HTTP 에러 0건)
- **모바일 스크린샷(A4) 시각 검수 및 마감 폴리싱 완료** (`src/features/result/ResultView.module.css`, `src/features/result/announcement.ts`, `src/features/result/resultHelpers.test.ts`):
  - `ConditionsBar`는 `jeehwanhee`의 `aaa840d` 390px 1줄 수정 그대로 유지
  - `PersonEditorList` 모바일 헤더 1줄 좌우 정렬(`이름·상태` 좌 / `해석 수정` 우)로 세로 여백 최적화
  - 공지 문구 회의 길이 표기를 `(N시간 이상)`으로 간결화해 390px 모바일 1줄 맞춤
  - 로컬 프로덕션 `npm run typecheck`, `npm test` 54/54, `npm run build`, `npm.cmd run test:e2e` **8/8 통과** 확인 완료
  - **17:17 최종 제출 직전 Cloud Run 배포 URL(`https://schedule-finder-188281510231.asia-northeast3.run.app`) `npm.cmd run test:e2e` 8/8 통과 (28.9초, 실제 Gemini AI)**: Core flow 3단계 9.8초(`[공지 문구 복사]` 15번째/총 28개, 콘솔·HTTP 에러 0), 모바일 390px 가로 넘침 0px, 해석 수정 재계산(AI 재호출 0), 조건부 분리, 2시간 유지, 빈 결과 `[조건 완화]`, 조건 즉시 반영, 단서 없는 입력 안내 전부 통과
  - **17:21 주간 응답 요약 표(`WeeklySummaryDrawer.tsx`, `ResultView.module.css`)**: `가능` 시간대 초록색 테두리·배경 강조(`.weeklySlotAvailable`), `조건부`·`불가` 상태별 배지 구분 적용 및 `typecheck` · `test` 54/54 · `build` · 로컬 E2E 8/8 통과
  - **17:22 제출용 Core flow 3단계 텍스트 파일 생성**: [submission/core_flow_3steps.txt](../submission/core_flow_3steps.txt) (`docs/SUBMISSION_DRAFT.md` 및 실제 화면 버튼 문구와 100% 일치)

## 공용 파일 / 타 팀원 요청
- 🔴 **`jeehwanhee` 버그 수정 요청 (`src/lib/parseValidation.ts` `shiftWeekdayOnlyToNextWeek`, 실사용 재현됨)**:
  - **증상**: 질문자 줄에만 `"오늘"`이 있고(`"[컴공 23 허정무] 다들 오늘 몇시에 시간 되시나요"`), 응답자 줄에는 요일·날짜 없이 시간만 적은 경우(`"[함영찬] 동아리 활동이 있어서 2시 ~ 6시까지 가능합니다"`) — Gemini가 오늘(`12/5`)로 맞게 해석해도 `shiftWeekdayOnlyToNextWeek`가 본인 근거 줄(`evidenceLines`)만 `THIS_WEEK_HINT`로 검사해 **강제로 `+7일`(다음 주 `12/12`)로 밀어버림**. (반면 자기 줄에 `"오늘"`을 다시 쓴 사람은 오늘 유지 → 같은 대화인데 날짜가 오늘/다음 주로 찢어짐)
  - **원인**: `src/lib/parseValidation.ts:75-80`에서 `THIS_WEEK_HINT.test(evidence)`가 `false`이면 본인 줄에 요일 언급이 없어도(`2시~6시`) `s.date < weekStart`를 무조건 `+7일` 보정함.
  - **수정 제안**:
    1. 본인 근거 줄(`evidence`)에 요일 표현(`/[월화수목금토일](?:요일)?/`)이 실제로 있을 때만 '요일만 말한 답장 → 다음 주' 보정을 적용하거나,
    2. 전체 대화(`lines.join(" ")`)에 `오늘|내일|모레`가 있고 본인 줄에 요일 표현이 없으면 `slots`를 그대로 유지(`return slots`).
    3. 테스트(`tests/weekShift.test.ts`): `"다들 오늘 몇시에 시간 되시나요"` + `"함영찬: 2시~6시 가능합니다"` 케이스에서 `+7일` 되지 않고 `baseDate` 유지되는지 검증 추가 부탁드립니다!
- `jeehwanhee` · `wjdan6`: 최종 배포 URL에서 `Gkadudcks` 마감 점검(근거·수정 재계산·빈 결과 `[조건 완화]`·공지/리마인드 복사·375px/390px 모바일·E2E 8/8) 모두 에러 0건으로 통과 확인하고 [docs/COPY_AUDIT.md](../docs/COPY_AUDIT.md)에 반영 완료했습니다.
