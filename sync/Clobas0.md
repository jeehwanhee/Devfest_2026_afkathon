# Clobas0 — 작업 현황

## 현재 작업 중 (LOCK — 다른 AI 수정 금지)
- `src/features/input/**` (`InputPanel.tsx` 등 입력 화면 컴포넌트)
- `src/data/samples/**` (팀플·스터디·동아리 6명 답장 프리셋 3종 + 검증된 폴백 `ParseResponse` 데이터)

## 작업 예정 (Next)
- `src/data/samples/presets.ts`: H 「팀플·스터디 일정 확정기」 예시 데이터 3종(메인 6명 전원 가능 프리셋 포함) 및 `schema.ts` 계약 준수 폴백 데이터 작성
- `src/features/input/InputPanel.tsx`: `InputPanelProps` 구현 + Browser Probe 규칙 준수 UI (`[예시 데이터로 체험하기]`, `[가능한 시간 찾기]`, `placeholder` 필수, `<button>`만 사용, 모바일 반응형)

## 완료됨 & 연동 정보 (Exports / API / Files)
- (없음)

## 공용 파일 / 타 팀원 요청
- (패키지 추가나 루트 라우터 연결이 필요하면 여기에 작성하세요 — 공용 파일은 `jeehwanhee`가 반영합니다)
