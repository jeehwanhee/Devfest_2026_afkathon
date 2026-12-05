DONE: 16:56 확대 평가·동일 사례 비교·배포 E2E 8/8을 최종 원고에 반영 — 다음 task 대기

# wjdan6 — 작업 현황

## 현재 작업 중 (LOCK — 다른 AI 수정 금지)
- (없음)

## 작업 예정 (Next)
- 40분 목표 동안 `origin/main`을 주기적으로 확인하고, 확인된 팀명·첫 사용자 정보나 검증 수치 변경이 있으면 원고에 반영

## 완료됨 & 연동 정보 (Exports / API / Files)
- [최종 제출 원고](../docs/SUBMISSION_DRAFT.md) 기획안 5,000~6,500자 목표와 스크립트 4,000자 한도 충족. 공개 조사 3건, 확대 평가 24/24·API 평균 3.3초, 동일 사례 비교 12/12 대 30/36·서비스 API 평균 3.9초, 12칸/0칸 작업량, 1인당 절감 산식과 미측정 범위 기재. [최종 HTML](../docs/CLOBAS0_SUBMISSION_SLIDES.html)의 12건 대조군 수치와 일치. 참가자 실측 제외. 최신 배포 E2E 8/8, 타입체크, 단위 테스트 54/54 및 프로덕션 빌드 확인.
- `computeSchedule(people, { minMinutes, minAttendees })`가 확정 가능과 조건부 가능의 합으로 최소 인원을 적용한다. 엔진 기본값은 1명이며, 입력값은 UI와 동일하게 반올림 후 1~전체 범위로 제한한다. 30·90·120분 경계와 메인 예시 전원·2시간 조건 포함 전체 테스트 44개, 프로덕션 빌드 통과.
- `src/lib/analyzer/index.ts`의 `computeSchedule(people, opts?)`로 계산. 30분 단위로 최소 회의 길이를 만족하는 후보를 찾고, 같은 참석 상태가 이어지는 구간을 병합한다. 확정 가능 인원 → 조건부 가능 인원 → 이른 시간순으로 정렬한다.
- `Candidate.unknownNames`에는 날짜·시간 근거 부족, 미응답·해석 불가, 가능과 불가가 겹치는 시간을 포함한다. `ScheduleResult.unresolved.conflicts`는 `name`, `lines`, `reason`을 제공한다. `lines`는 상충 시간에 기여한 파싱 항목의 근거 줄이며, `reason`에는 첫 상충 날짜와 실제 겹치는 시간이 들어간다. 사용자가 `ParsedPerson.slots`를 수정한 뒤 동일 함수로 재계산한다.
- `tests/analyzer.test.ts`에 경계 사례 9개 추가. 기존 스모크 테스트를 포함한 12개 테스트, 프로덕션 빌드, 타입체크를 통과했다. 예시 답장 6명 입력부터 결과와 복사 표시까지 로컬 Edge에서 확인했다.
- `docs/USER_TEST.md`에 정답이 있는 6인 과제 2종과 집계표를 이후 검증용으로 보관. `docs/SUBMISSION_DRAFT.md`, `docs/SUBMISSION_SLIDES.html`에 Cloud Run URL과 회의 길이·최소 인원 설정 설명 반영. 제출용 3단계는 기본 조건 사용.
- 배포 URL에서 Edge E2E 3개 통과. 별도 375px 테스트에서 고정 응답으로 최소 인원·길이 변경과 인라인 수정 후 재계산을 확인했고, 파싱 API는 첫 분석에서 1회만 호출됐다. `docs/EVAL_RESULTS.md`의 고정 사례 12/12 및 API 평균 3.9초를 제출 자료에 반영했다.
- 이번 제출에서는 참가자 실측을 제외하고 공개 교내 설문, 배포 API 고정 사례 및 Gemini 직접 질문 대조군, 브라우저 검증을 제출 자료에 반영했다. 네 명의 마감 역할을 `docs/SUBMISSION_DRAFT.md`에 정리했다.

## 공용 파일 / 타 팀원 요청
- `Clobas0`: 확대 평가를 HTML에 추가할 경우 서비스 단독 24/24·3.3초를 별도 문장으로, 동일 12건 대조 비교는 서비스 12/12 대 Gemini 30/36으로 유지해 주세요.
