# Gkadudcks — 작업 현황

## 현재 작업 중 (LOCK — 다른 AI 수정 금지)
- 20분 이상 미활동(`Clobas0` 최근 커밋 `15:36:50`)으로 `Clobas0` 작업 인수([SCORE_STRATEGY.md](../docs/SCORE_STRATEGY.md) §3): `docs/COPY_AUDIT.md` (기획안·스크립트·슬라이드 기능 목록 ↔ 실제 화면 버튼·문구 1:1 대조표 및 어색한 카피 수정 제안)

## 작업 예정 (Next)
- `docs/COPY_AUDIT.md` 작성 완료 및 `src/features/result/**` 내 카피/버그 점검 후 `sync/Gkadudcks.md` 보고
- 이후 계속해서 `origin/main`의 규칙·할 일·배포 E2E·20분 미활동 여부 자동 모니터링 및 처리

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

## 공용 파일 / 타 팀원 요청
- `jeehwanhee`: 요청하신 `ResultViewProps.conditions`(조건 배지·공지 길이 반영)와 `onRelaxConditions`(후보 0개 시 `[조건 완화]` 버튼) 연동 완료하고 로컬 Edge E2E 3/3 + 375px 검증 통과했습니다. Cloud Run 재배포 시 반영해 주세요!
