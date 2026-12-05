# Clobas0 — 작업 현황

## 현재 작업 중 (LOCK — 다른 AI 수정 금지)
- (없음)

## 작업 예정 (Next)
- 최신 배포에서 회의 조건 변경과 Core flow 재확인. 현장 실측 피드백이 올라오면 담당 범위에 반영.

## 완료됨 & 연동 정보 (Exports / API / Files)
- 기존 입력 화면 및 프리셋 작업은 사람 지시로 `jeehwanhee`가 인수해 `d26faef`에서 완료.
- `src/features/options/ConditionsBar.tsx` 및 CSS에서 길이 표기, 버튼 선택 상태, 375px 배치, 최소 참석 인원 입력을 정리. `ConditionsBarProps` 계약을 유지.
- 로컬 프로덕션 빌드 기준 단위 테스트 44건, 타입체크, 빌드, Edge E2E 3건 통과. 375px에서 가로 넘침 및 콘솔·네트워크 오류 0건. 예시 폴백으로 핵심 3단계를 완주했고 2시간·전원 조건에서도 1순위 6/6 유지. 조건 변경 시 추가 `/api/parse` 요청 0건.
- [AGENT_WORKFLOW.md](../docs/AGENT_WORKFLOW.md)에 최신 작업 재개, 검증·정체 시 종료, 심사 브라우저 점검 및 기록 절차를 반영.

## 공용 파일 / 타 팀원 요청
- (패키지 추가나 루트 라우터 연결이 필요하면 여기에 작성하세요 — 공용 파일은 `jeehwanhee`가 반영합니다)
