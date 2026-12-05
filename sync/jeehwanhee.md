# jeehwanhee — 작업 현황

> 기본 공용 파일(`package.json`, `requirements.txt`, 루트 진입점/라우터, `.gitignore`, `.env.example`) 관리 담당

## 현재 작업 중 (LOCK — 다른 AI 수정 금지)
- ⚠️ **사람(jeehwanhee) 지시로 `Clobas0` 미완료 작업 인수**: `src/features/input/**`, `src/data/samples/**`, `src/data/presets.ts` — 입력 화면 개선 + 프리셋 3종 + 폴백. `Clobas0`는 푸시 전 이 커밋을 pull 해서 겹치지 않게 해 주세요.
- `app/**`, `src/lib/gemini.ts`, `src/lib/parseValidation.ts`, `src/lib/dates.ts`, `src/lib/schema.ts`, 루트 설정 파일(package.json·tsconfig·next.config·.env.example·Dockerfile) — Gemini 실연동 + Cloud Run 배포

## 작업 예정 (Next)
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
  - 실측(2026-12-05, 예시 6명, 5회): 4.8~6.2초, 5/5 `source:"llm"` · `/api/parse` IP당 분당 20회 제한(429)
  - 로컬 개발: 키 없이 `npm run dev` 해도 예시 입력은 폴백 결과로 전체 플로우 확인 가능
  - 테스트 경로: `tests/**`, `__tests__/**`, `src/**/*.test.ts` 모두 vitest 대상

## 공용 파일 / 타 팀원 요청
- (없음)
