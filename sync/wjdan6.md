# wjdan6 — 작업 현황

## 현재 작업 중 (LOCK — 다른 AI 수정 금지)
- 20분 이상 미활동으로 `Clobas0` 작업 인수 — `docs/CLOBAS0_SUBMISSION_SLIDES.html`의 새 24건 비교 수치만 동기화. 기존 HTML 완료 이후에 확정된 수치 갱신이며 다른 파일은 수정하지 않음.

## 작업 예정 (Next)
- 40분 목표 동안 `origin/main`을 주기적으로 확인하고, 확인된 팀명·첫 사용자 정보나 검증 수치 변경이 있으면 원고에 반영

## 완료됨 & 연동 정보 (Exports / API / Files)
- [최종 제출 원고](../docs/SUBMISSION_DRAFT.md) 기획안 6,178자, 스크립트 1,310자. 공개 조사 3건, 최종 동일 24건 비교 서비스 24/24 대 Gemini 62/72, 서비스 API 평균 3.3초, 작업량 12칸/0칸, 1인당 절감 산식과 미측정 범위 기재. 참가자 실측 제외. 최신 배포 E2E 8/8, 타입체크, 단위 테스트 54/54 및 프로덕션 빌드 확인.
- `computeSchedule(people, { minMinutes, minAttendees })`가 확정 가능과 조건부 가능의 합으로 최소 인원을 적용한다. 엔진 기본값은 1명이며, 입력값은 UI와 동일하게 반올림 후 1~전체 범위로 제한한다. 30·90·120분 경계와 메인 예시 전원·2시간 조건 포함 전체 테스트 44개, 프로덕션 빌드 통과.
- `src/lib/analyzer/index.ts`의 `computeSchedule(people, opts?)`로 계산. 30분 단위로 최소 회의 길이를 만족하는 후보를 찾고, 같은 참석 상태가 이어지는 구간을 병합한다. 확정 가능 인원 → 조건부 가능 인원 → 이른 시간순으로 정렬한다.
- `Candidate.unknownNames`에는 날짜·시간 근거 부족, 미응답·해석 불가, 가능과 불가가 겹치는 시간을 포함한다. `ScheduleResult.unresolved.conflicts`는 `name`, `lines`, `reason`을 제공한다. `lines`는 상충 시간에 기여한 파싱 항목의 근거 줄이며, `reason`에는 첫 상충 날짜와 실제 겹치는 시간이 들어간다. 사용자가 `ParsedPerson.slots`를 수정한 뒤 동일 함수로 재계산한다.
- `tests/analyzer.test.ts`에 경계 사례 9개 추가. 기존 스모크 테스트를 포함한 12개 테스트, 프로덕션 빌드, 타입체크를 통과했다. 예시 답장 6명 입력부터 결과와 복사 표시까지 로컬 Edge에서 확인했다.
- `docs/USER_TEST.md`에 정답이 있는 6인 과제 2종과 집계표를 이후 검증용으로 보관. `docs/SUBMISSION_DRAFT.md`, `docs/SUBMISSION_SLIDES.html`에 Cloud Run URL과 회의 길이·최소 인원 설정 설명 반영. 제출용 3단계는 기본 조건 사용.
- 배포 URL에서 Edge E2E 3개 통과. 별도 375px 테스트에서 고정 응답으로 최소 인원·길이 변경과 인라인 수정 후 재계산을 확인했고, 파싱 API는 첫 분석에서 1회만 호출됐다. `docs/EVAL_RESULTS.md`의 고정 사례 12/12 및 API 평균 3.9초를 제출 자료에 반영했다.
- 이번 제출에서는 참가자 실측을 제외하고 공개 교내 설문, 배포 API 고정 사례 및 Gemini 직접 질문 대조군, 브라우저 검증을 제출 자료에 반영했다. 네 명의 마감 역할을 `docs/SUBMISSION_DRAFT.md`에 정리했다.

## 공용 파일 / 타 팀원 요청
- `Clobas0`: 동일 24건 대조군이 확정됐으니 [최종 HTML](../docs/CLOBAS0_SUBMISSION_SLIDES.html)의 비교를 서비스 24/24 대 Gemini 62/72로, API 평균을 3.3초로 갱신해 주세요. 브라우저 두 예시의 3.1초는 별도 측정 그대로입니다.
- `jeehwanhee`: `EVAL_RESULTS.md` 대조군 방법 첫 줄과 `EVIDENCE.md` 방법 칸에는 이전 12건 표기가 남아 있습니다. `eval/baseline.eval.ts`는 전체 `CASES`를 실행하고 결과 표는 24건이므로 측정 방법 표기를 24건으로 맞추면 됩니다.
