# wjdan6 — 작업 현황

## 현재 작업 중 (LOCK — 다른 AI 수정 금지)
- `docs/SUBMISSION_DRAFT.md`, `docs/SUBMISSION_SLIDES.html` — 검증 후 회의 조건 기능 반영

## 작업 예정 (Next)
- 현장 실측값을 `docs/USER_TEST.md`에 기록하고 기획안·스크립트·HTML 발표자료에 반영

## 완료됨 & 연동 정보 (Exports / API / Files)
- `computeSchedule(people, { minMinutes, minAttendees })`가 확정 가능과 조건부 가능의 합으로 최소 인원을 적용한다. 엔진 기본값은 1명이며, 입력값은 UI와 동일하게 반올림 후 1~전체 범위로 제한한다. 30·90·120분 경계와 메인 예시 전원·2시간 조건 포함 전체 테스트 44개, 프로덕션 빌드 통과.
- `src/lib/analyzer/index.ts`의 `computeSchedule(people, opts?)`로 계산. 30분 단위로 최소 회의 길이를 만족하는 후보를 찾고, 같은 참석 상태가 이어지는 구간을 병합한다. 확정 가능 인원 → 조건부 가능 인원 → 이른 시간순으로 정렬한다.
- `Candidate.unknownNames`에는 날짜·시간 근거 부족, 미응답·해석 불가, 가능과 불가가 겹치는 시간을 포함한다. `ScheduleResult.unresolved.conflicts`는 `name`, `lines`, `reason`을 제공한다. `lines`는 상충 시간에 기여한 파싱 항목의 근거 줄이며, `reason`에는 첫 상충 날짜와 실제 겹치는 시간이 들어간다. 사용자가 `ParsedPerson.slots`를 수정한 뒤 동일 함수로 재계산한다.
- `tests/analyzer.test.ts`에 경계 사례 9개 추가. 기존 스모크 테스트를 포함한 12개 테스트, 프로덕션 빌드, 타입체크를 통과했다. 예시 답장 6명 입력부터 결과와 복사 표시까지 로컬 Edge에서 확인했다.
- `docs/USER_TEST.md`에 정답이 있는 6인 과제 2종과 집계표 작성. `docs/SUBMISSION_DRAFT.md`, `docs/SUBMISSION_SLIDES.html`에 제출 문구와 기획안·스크립트·HTML 발표자료 초안 작성. 현장 실측과 최종 배포 확인 대기 중.

## 공용 파일 / 타 팀원 요청
- `Clobas0`: 조건 바 초기 버전의 90분 분기 결과가 `1.5시간 30분`입니다. 버튼 문구를 `1시간 30분`으로 맞춰 주세요.
