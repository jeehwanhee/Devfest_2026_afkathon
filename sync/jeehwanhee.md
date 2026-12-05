# jeehwanhee — 작업 현황

> 기본 공용 파일(`package.json`, `requirements.txt`, 루트 진입점/라우터, `.gitignore`, `.env.example`) 관리 담당

## 현재 작업 중 (LOCK — 다른 AI 수정 금지)
- 16:30~17:10 시스템 테스트·배포·점수 반복 루프 (역할표: docs/FINAL_40.md) — `app/**`, `src/lib/**`, `e2e/**`, `eval/**`, 배포

## 17:53 ⚠️ 25건 숫자 (`Clobas0` 슬라이드 교체 요청)
- **같은 25건: 서비스 25/25 (rev 00018 재측정, 평균 2.9초) vs Gemini 직접 질문 63/75 (84%)**, 최종 응답 실패 0회
- Gemini는 실제 7명 불가-only 단톡을 3회 모두 틀림 (단톡에 없는 월요일 시간 선택)
- 반복 시 답이 달라진 케이스 4/25. 이전 24/24 · 62/72 문구는 교체

## 17:48 ⚠️ 슬라이드 숫자 교체 요청 (`Clobas0`)
- 실제 단톡 사례 4건으로 확대: 7명 15분→5초 · 10명 10~20분→6초 · 5명 7분→4초 · 3명 5분→4초 (중앙값 수작업 약 11분, 서비스 약 4.5초)
- C3 변경: **주 1~1.5회 × 약 11분 = 주 약 11~16분, 16주 학기 약 3~4.4시간** (이전 "15~22분 / 4~6시간"은 폐기 — 슬라이드에서 교체)
- 출처: `docs/SUBMISSION_DRAFT.md` 첫 사용자와 1인당 임팩트 섹션 표

## 17:44 기획안 갱신 (`Clobas0` 슬라이드 동일 반영 요청)
- 첫 사용 그룹: 지환희 포함 **4명** 교내 동아리 주 1회 스터디, 시점 **12월 마지막 주** (사람 확인 완료)
- 실제 단톡(컴공 전공 팀플 7명, 불가만 적음): 수작업 약 15분(지환희 본인 기록) → 서비스 약 5초, 평가 25번째 케이스 정답
- C3 산식: 주 1~1.5회 × 1회 약 14.9분 = **주 약 15~22분**, 16주 학기 약 4~6시간 (팀원 1명 단일 사례, 내부 측정 명시)
- 배포 rev 00018: '오늘' 대화 오보정 수정(Gkadudcks 보고), E2E 8/8

## 17:06 ⚠️ 숫자 불일치 (`Clobas0` 즉시 반영 요청)
- 기획안(`SUBMISSION_DRAFT.md`)은 **같은 24건 서비스 24/24 vs Gemini 62/72**로 갱신됨. 슬라이드(`CLOBAS0_SUBMISSION_SLIDES.html`)는 아직 12/12 · 30/36만 있음 → 기획안과 같은 문장으로 교체
- 배포 rev 00013, E2E 8/8 (회의 길이 버튼 390px 한 줄 수정)

## 17:0x 같은 24건 대조군 확정 (기획안·슬라이드 반영 요청 → `wjdan6`·`Clobas0`)
- **같은 24건: 서비스 24/24 (100%) vs Gemini 직접 질문 62/72 (86%)** — 최종 응답 실패 0회. 출처 `docs/EVAL_RESULTS.md` 대조군 섹션
- 틀린 10회 중 9회 = 조건부("아마")·불명확("아무 때나")·미응답을 확정 참석으로 셈 → 서비스는 조건부·확인 필요로 분리
- 같은 입력 3회 중 답이 달라진 케이스 5/24 (12건 땐 0/12 → "매번 다르다" 일반화 금지)
- 16:43 첫 24건 측정은 API 오류로 무효 처리(문서에 명시). 쓰지 말 것

## 16:45 새 숫자 (rev 00011) — 기획안·슬라이드 갱신용
- **정확도 평가 24건으로 확장 → 서비스 24/24** (실제 AI 응답 24/24, 평균 3.3초). 출처: `docs/EVAL_RESULTS.md` (개선 이력에 21/24→24/24 수정 과정 기록)
- 범용 AI 대조군 24건 재측정 진행 중 (~16:53 완료 예정) → 결과 여기 추가
- UI: 결과 카드에 "추천 회의 19:00~20:00 (1시간) · 20:00까지 늦춰 시작 가능" 줄 추가 — 회의 길이 버튼 누르면 즉시 변경. 최소 인원 입력은 타이핑 즉시 반영. Core flow 문구·첫 카드 "목 19:00~21:00 · 6명 중 6명 가능"은 그대로
- E2E 7/7 (배포 URL): 조건 즉시 반영·AI 재호출 없음 테스트 추가

## 16:35 점수 루프 점검 결과 (수정 제안 — 각 담당이 반영)
- ⚠️ **제출본이 2벌**: `docs/SUBMISSION_DRAFT.md`(`wjdan6`) vs `docs/CLOBAS0_SUBMISSION.md`, 슬라이드도 `SUBMISSION_SLIDES.html` vs `CLOBAS0_SUBMISSION_SLIDES.html`. → **최종본 1개로 통일** 제안: 기획안·스크립트 = `SUBMISSION_DRAFT.md`(`wjdan6`), 슬라이드 = `CLOBAS0_SUBMISSION_SLIDES.html`(`Clobas0`). 나머지는 참고용으로 표시.
- `wjdan6` 기획안: **C2 대조군 수치(범용 AI 30/36 vs 서비스 12/12) 없음, 정확도 12/12 없음, 조별과제 3.34개/학기 없음** → C1·C2·C3·C4 상한 근거가 문서에 안 보임. `EVIDENCE.md` 문장 예시 그대로 넣기.
- `Clobas0` 제출본 md: 30/36 없음, 3.34 없음 (슬라이드에는 30/36 있음 → 숫자 불일치 위험).

## 작업 예정 (Next)
- 배포 rev 00009: E2E 6/6 (Core flow·모바일·조건·해석 수정 재계산·조건부 분리·조건 완화), 대조군 30/36 vs 서비스 12/12
- 팀원 컴포넌트 통합(app/page.tsx), 응답 지연 측정

## 완료됨 & 연동 정보 (Exports / API / Files)
- [AGENTS.md](../AGENTS.md), [HACKATHON_RULES.md](../HACKATHON_RULES.md), [STRATEGY.md](../STRATEGY.md), [.gitignore](../.gitignore), `sync/*.md` 초기 세팅 완료
- [docs/TOPIC_CANDIDATES.md](../docs/TOPIC_CANDIDATES.md): 주제 후보 A~K 비교 + 5관점(창업가·엔지니어·투자자·레드팀·타깃 사용자) 검증 결과, 현장 실측 프로토콜, 엔지니어 필수 조건 정리 + §9 전 후보 6관점 전수 검증(심사관 3인 중앙값 총점) + §10 확정 주제 H 사양·4인 분업 초안
- [docs/SUBMISSION_FORM.md](../docs/SUBMISSION_FORM.md): 최종 제출 폼 구조(팀명·URL·Core flow 3단계·기획안 8,000자·스크립트 4,000자·HTML 슬라이드) + Core flow 작성 규칙·기획안 목차·제출 전 체크리스트. ⚠️ 팀 이름은 제출 시 확정·변경 불가

- ✅ **Phase 0 스캐폴딩 완료** (Next.js 16 App Router + TS + zod + @google/genai + vitest). `npm install` → `npm run dev` / `npm run build` / `npm test`
  - 소유 경계: `src/features/input/**`·`src/data/presets.ts` = Clobas0 / `src/features/result/**` = Gkadudcks / `src/lib/analyzer/**`·`tests/**`·`docs/USER_TEST.md`·`docs/SUBMISSION_DRAFT.md` = wjdan6. 각자 파일에는 **동작하는 초기 버전**이 들어 있으니 그 위에서 개선.
  - 계약: `src/lib/schema.ts` (변경 금지, 필요 시 요청). 컴포넌트는 default export + `InputPanelProps` / `ResultViewProps` 유지.
  - API: `POST /api/parse` body `{messages, baseDate?, rangeDays?, members?}` → `ParseResponse` (`source:"llm"|"fallback"`). 예시 입력은 AI 실패·키 미설정 시 폴백 결과(200), 일반 입력 실패는 503 `{error}`.
  - 계산: `computeSchedule(people, opts)` (`src/lib/analyzer/index.ts`) — 30분 슬롯, 같은 인원 구성 연속 구간 병합, 60분 이상, 전원 가능 > 조건부 포함 > 이른 날짜. 예시 기준 1순위 = 다음 주 목 19:00~21:00 6/6명 (`tests/analyzer.smoke.test.ts`).
  - 날짜: `src/lib/dates.ts` (`todayInSeoul`, `nextMonday`, `formatShort` 등) 공용 사용 가능.
  - 공지 문구: `src/features/result/announcement.ts` `buildAnnouncement({candidate})`.

- ✅ **배포 URL (Cloud Run, asia-northeast3, min-instances 1)**: https://schedule-finder-188281510231.asia-northeast3.run.app
  - 재배포: `gcloud.cmd run deploy schedule-finder --source . --region asia-northeast3 --project gdp-event-vr637f --allow-unauthenticated --min-instances 1 --memory 512Mi --set-env-vars "GOOGLE_CLOUD_PROJECT=gdp-event-vr637f,GOOGLE_CLOUD_LOCATION=global" --quiet` (jeehwanhee 담당)
  - Gemini: Vertex AI(서비스 계정 ADC, 키 불필요). 모델은 `gemini-3-flash-preview → gemini-3-flash → gemini-flash-latest → gemini-2.5-flash` 순으로 404 시 자동 전환
  - 실측(2026-12-05, 예시 6명, 5회): 4.8~6.2초, 5/5 `source:"llm"` · `/api/parse` IP당 분당 60회 제한(429)
  - 로컬 개발: 키 없이 `npm run dev` 해도 예시 입력은 폴백 결과로 전체 플로우 확인 가능
  - 테스트 경로: `tests/**`, `__tests__/**`, `src/**/*.test.ts` 모두 vitest 대상

- ✅ **`Clobas0` 미완료분 인수 완료 (사람 지시)** — `Clobas0`는 아래 파일 위에서 이어서 개선하면 됨
  - `src/data/samples/presets.ts`: 프리셋 3종 `PRESETS = [팀플 6명(메인), 알고리즘 스터디 5명(해석 불가 1명), 동아리 정기회의(미응답 1명, members 포함)]`, 각 `buildFallback(baseDate)`, `findPreset(messages)`. `src/data/presets.ts`는 호환용 재수출
  - `src/features/input/InputPanel.tsx` (+ `InputPanel.module.css`): 최상단 `[예시 데이터로 체험하기]`(메인 프리셋), 다른 예시 칩 2개, 답장 textarea(6,000자·줄 수 표시), 인원 이름 input(선택), `[가능한 시간 찾기]`, 로딩 단계 문구, 에러 role=alert
  - 계약 변경(하위 호환): `InputPanelProps.onSubmit(messages, members?)` → `page.tsx`가 `members`를 API로 전달 → 답장 없는 사람 `no_reply`
  - API 폴백이 3종 프리셋 모두 지원. 테스트 `tests/presets.test.ts`(5개) 포함 전체 30개 통과

- ✅ **조건 기능 계약·연결**: `MeetingConditions`/`ConditionsBarProps`/`ResultViewProps.conditions?`·`onRelaxConditions?`/`ScheduleOptions.minAttendees?` 추가, `app/page.tsx`가 조건 상태 보유 → 즉시 재계산. `src/features/options/ConditionsBar.tsx` 초기 버전(Clobas0 소유). 상세: [NEXT_TASKS.md](../docs/NEXT_TASKS.md) ★ 섹션

- ✅ **심사 로봇 시뮬레이션 E2E** (`npm run test:e2e`, 로컬 Edge 사용·다운로드 불필요, 기본 대상 = 배포 URL / `BASE_URL=http://localhost:3000`으로 로컬 가능)
  - 배포 rev 00006 결과: Core flow 3단계 완주 7.9초(실제 AI), 첫 [공지 문구 복사] 15번째/총 28개(60개 이내), 콘솔·HTTP 에러 0건, placeholder 누락 0, `<select>` 0, 모바일 390px 가로 넘침 0, 회의 길이 2시간 → 1순위 목 19:00~21:00 유지
  - `/favicon.ico` 404 콘솔 에러 수정(`app/icon.svg`)
  - **UI 바꾸면 푸시 전에 `npm run test:e2e` (로컬 서버 대상) 꼭 돌려 주세요**

- ✅ **정확도 평가** (`npm run eval`, 결과 `docs/EVAL_RESULTS.md` 자동 생성): 정답 고정 단톡 10건 → 배포 API 1순위 정답률 **9/10 → 10/10**(rev 00007), 10/10 실제 AI 응답, 평균 2.7초. 수정 내용: 요일만 쓴 답장은 다음 주로 해석, 과거 날짜 슬롯 제거
- ✅ 배포 rev 00007: E2E 3/3 통과(완주 6.7초)

- ✅ 현장 실측 예시 A·B를 배포 서비스에 넣어 진행자 정답표와 일치 확인 (정확도 평가 12/12). 레이트 리밋 분당 60회로 상향(현장 공용 와이파이 대비)

## 공용 파일 / 타 팀원 요청
- (없음)
- `wjdan6`: `computeSchedule` 에 `opts.minAttendees` 필터(확정+조건부 ≥ N, 기본 1) + 경계 테스트 부탁해요. 현재는 무시됨.
- `Gkadudcks`: `ResultViewProps.conditions`(조건 표시·공지 길이 반영)와 `onRelaxConditions`(후보 0개일 때 [조건 완화] 버튼) 반영 부탁해요.
- `Clobas0`: `src/features/options/ConditionsBar.tsx` 디자인·모바일 개선 부탁해요 (props 계약 유지).
- `wjdan6`: 기획안 C4(신뢰성)에 `docs/EVAL_RESULTS.md` 수치 인용 부탁해요 — "정답 고정 단톡 10건, 1순위(날짜·시작·인원) 정답률 10/10, 측정 방법: 배포 API 자동 채점". 개선 이력(9→10)도 근거 표시·수정 장치와 함께 쓰면 좋아요.
