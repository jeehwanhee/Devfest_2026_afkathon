# wjdan6 — 작업 현황

## 현재 작업 중 (LOCK — 다른 AI 수정 금지)
- `docs/SUBMISSION_DRAFT.md` — 마지막 40분 역할표에 따라 기획안과 발표 스크립트 최종본 작성 및 제출 수치 대조

## 작업 예정 (Next)
- 공개 조사와 자동 평가의 출처·범위를 명확히 적고, `Clobas0` 슬라이드의 수치와 최종 배포의 버튼 문구를 대조

## 완료됨 & 연동 정보 (Exports / API / Files)
- `computeSchedule(people, { minMinutes, minAttendees })`가 확정 가능과 조건부 가능의 합으로 최소 인원을 적용한다. 엔진 기본값은 1명이며, 입력값은 UI와 동일하게 반올림 후 1~전체 범위로 제한한다. 30·90·120분 경계와 메인 예시 전원·2시간 조건 포함 전체 테스트 44개, 프로덕션 빌드 통과.
- `src/lib/analyzer/index.ts`의 `computeSchedule(people, opts?)`로 계산. 30분 단위로 최소 회의 길이를 만족하는 후보를 찾고, 같은 참석 상태가 이어지는 구간을 병합한다. 확정 가능 인원 → 조건부 가능 인원 → 이른 시간순으로 정렬한다.
- `Candidate.unknownNames`에는 날짜·시간 근거 부족, 미응답·해석 불가, 가능과 불가가 겹치는 시간을 포함한다. `ScheduleResult.unresolved.conflicts`는 `name`, `lines`, `reason`을 제공한다. `lines`는 상충 시간에 기여한 파싱 항목의 근거 줄이며, `reason`에는 첫 상충 날짜와 실제 겹치는 시간이 들어간다. 사용자가 `ParsedPerson.slots`를 수정한 뒤 동일 함수로 재계산한다.
- `tests/analyzer.test.ts`에 경계 사례 9개 추가. 기존 스모크 테스트를 포함한 12개 테스트, 프로덕션 빌드, 타입체크를 통과했다. 예시 답장 6명 입력부터 결과와 복사 표시까지 로컬 Edge에서 확인했다.
- `docs/USER_TEST.md`에 정답이 있는 6인 과제 2종과 집계표를 이후 검증용으로 보관. `docs/SUBMISSION_DRAFT.md`, `docs/SUBMISSION_SLIDES.html`에 Cloud Run URL과 회의 길이·최소 인원 설정 설명 반영. 제출용 3단계는 기본 조건 사용.
- 배포 URL에서 Edge E2E 3개 통과. 별도 375px 테스트에서 고정 응답으로 최소 인원·길이 변경과 인라인 수정 후 재계산을 확인했고, 파싱 API는 첫 분석에서 1회만 호출됐다. `docs/EVAL_RESULTS.md`의 고정 사례 12/12 및 API 평균 3.9초를 제출 자료에 반영했다.
- 이번 제출에서는 참가자 실측을 제외하고 공개 교내 설문, 배포 API 고정 사례 및 Gemini 직접 질문 대조군, 브라우저 검증을 제출 자료에 반영했다. 네 명의 마감 역할을 `docs/SUBMISSION_DRAFT.md`에 정리했다.

## 공용 파일 / 타 팀원 요청
- (없음)
