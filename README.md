# 팀플·스터디 일정 확정기

> 2026 DevFest AFK Hackathon · 팀 **아몰랑해줭** (`jeehwanhee` · `Clobas0` · `Gkadudcks` · `wjdan6`)

단톡방에 쌓인 "화목 저녁 7시 이후", "수요일은 알바라 안 돼", "불가: 화 11:00~15:00" 같은 답장을 **그대로 붙여넣으면**, 모두가 모일 수 있는 회의 시간을 찾아 주고 확정 공지 문구까지 만들어 주는 웹 서비스입니다.

- **배포 URL**: https://devfest-2026-afkathon.vercel.app
- 로그인·설치·API 키 없이 바로 사용할 수 있습니다.
- AI 해석은 IP당 분당 5회·하루 30회까지입니다. 한도를 넘어도 예시 데이터 체험은 계속 됩니다.

## 30초 체험 (핵심 흐름 3단계)

1. 첫 화면 상단 **[예시 데이터로 체험하기]** → 팀플 단톡 답장 6명분이 채워집니다.
2. **[가능한 시간 찾기]** → 추천 시간 3개가 나오고, 첫 카드에 `6명 중 6명 가능`과 사람별 근거 답장이 보입니다.
3. 첫 카드의 **[공지 문구 복사]** → `복사됨` 표시와 단톡에 붙여넣을 확정 공지가 나타납니다.

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| 답장 그대로 붙여넣기 | 참석자가 새 표에 입력할 필요 없이, 일정 담당자가 기존 단톡 답장을 한 번 붙여넣음 |
| AI 해석 + 코드 계산 | Gemini가 답장을 사람별 가능·불가·조건부 시간과 **근거 줄 번호**로 해석하고, 교집합·랭킹은 코드가 결정적으로 계산 |
| 근거 표시·검수 | 사람마다 원문 줄 `[L002]` 표시, 조건부("아마 될 듯")·해석 불가·미응답·상충 응답을 따로 분리 |
| 해석 수정 → 즉시 재계산 | 사람별 시간을 고치면 AI 재호출 없이 결과·공지가 바로 갱신 |
| 회의 조건 | 회의 길이(30분·1시간·1시간 30분·2시간), 최소 참석 인원(숫자·과반·전원), 후보가 없으면 **[조건 완화]** |
| 불가 시간만 적은 답장 | 적지 않은 시간(09:00~23:00)을 가능으로 계산하고 그 사실을 화면에 안내 |
| 공지·리마인드 복사 | 확정 공지(회의 길이·서비스 링크 포함), 미확정 인원 리마인드 문구 |

## 검증 결과 (2026-12-05, 대회 당시 Cloud Run 배포 기준)

| 항목 | 결과 | 상세 |
| --- | --- | --- |
| 정확도 (정답 고정 단톡 25건) | **서비스 25/25** vs Gemini 직접 질문 63/75 (84%) | [docs/EVAL_RESULTS.md](docs/EVAL_RESULTS.md) |
| 브라우저 E2E (배포 URL, Edge) | **8/8** — 핵심 3단계, 모바일 390px, 콘솔 에러 0, 해석 수정 재계산, 조건 즉시 반영 등 | [e2e/](e2e/) |
| 단위 테스트 | 71개 통과 (AI 호출 제한 포함, Vercel 이전 후) | [tests/](tests/) |

## 구조

```
app/
  page.tsx              # 화면 조립 (입력 → 조건 바 → 결과)
  api/parse/route.ts    # POST /api/parse: 레이트 리밋 → zod 검증 → Gemini 해석 → 근거·날짜 검증
src/
  lib/
    schema.ts           # 팀 공용 타입 계약
    gemini.ts           # Vertex AI / Gemini 호출 (모델 폴백, 타임아웃, JSON 스키마)
    parseValidation.ts  # 근거 줄 검증, 과거 날짜 제외, 요일 → 다음 주 보정
    unavailableOnly.ts  # 불가 시간만 적은 답장 보정
    analyzer/           # 30분 단위 교집합·랭킹 계산 엔진
  features/
    input/              # 입력 화면 + 예시 프리셋
    options/            # 회의 길이·최소 인원 조건 바
    result/             # 추천 카드, 검수·수정, 공지·리마인드
  data/samples/         # 예시 단톡 + AI 실패 시 폴백 결과
tests/ · e2e/ · eval/   # 단위 · 브라우저 E2E · 정확도 평가
docs/                   # 제출 원고, 평가 결과, 근거 자료
```

## 로컬 실행

```bash
npm install
cp .env.example .env.local   # 아래 중 하나 설정 (없으면 예시 입력만 폴백 결과로 동작)
npm run dev                  # http://localhost:3000
```

| 환경변수 | 설명 |
| --- | --- |
| `GEMINI_API_KEY` | Google AI Studio 키 (방법 1, Vercel 배포 기본값) |
| `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION=global` | Vertex AI + ADC (방법 2, Cloud Run). 로컬은 `gcloud auth application-default login` 필요 |

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run typecheck` · `npm test` · `npm run build` | 타입 체크 · 단위 테스트 · 빌드 |
| `npm run test:e2e` | 배포 URL E2E (`BASE_URL=http://localhost:3000` 으로 로컬 대상) — 로컬 Edge 사용 |
| `npm run eval` | 배포 API 정확도 평가 → `docs/EVAL_RESULTS.md` 갱신 (`EVAL_URL` 로 대상 변경) |
| `npm run eval:baseline` | 범용 AI 직접 질문 대조군 (로컬 ADC 필요) |

## 배포 (Vercel)

`main` 에 푸시하면 Vercel이 자동으로 배포합니다.

1. Vercel에서 이 저장소를 Import (Framework: Next.js, 나머지 기본값)
2. Environment Variables에 `GEMINI_API_KEY` (Google AI Studio 키)만 설정 — `GOOGLE_CLOUD_PROJECT` 는 넣지 않음
3. 환경변수를 바꾼 뒤에는 Deployments에서 Redeploy

| 운영 설정 | 값 | 위치 |
| --- | --- | --- |
| 모델 우선순위 | `gemini-3.5-flash` → `gemini-3.5-flash-lite` → 이전 모델 (404면 다음 모델) | `src/lib/gemini.ts` |
| 전체 요청 제한 | IP당 분당 60회 | `src/lib/rateLimit.ts` |
| AI 호출 제한 | IP당 분당 5회 · 하루 30회 (예시 입력은 한도 초과 시 예시 결과로 응답) | `src/lib/rateLimit.ts` |

제한은 서버 인스턴스 메모리 기준이라 인스턴스 사이에 공유되지 않습니다.

> 대회 당시에는 Cloud Run(Vertex AI, `asia-northeast3`)에 배포했고, 행사용 GCP 프로젝트 종료에 맞춰 Vercel로 옮겼습니다. Cloud Run으로 배포하려면 `GOOGLE_CLOUD_PROJECT`·`GOOGLE_CLOUD_LOCATION=global` 을 설정하고 `gcloud run deploy --source .` 를 사용하세요(Dockerfile 포함).

## 제출 자료

- 제출 원고(기획안·발표 스크립트): [docs/SUBMISSION_DRAFT.md](docs/SUBMISSION_DRAFT.md)
- 발표 자료: [docs/CLOBAS0_SUBMISSION_SLIDES.html](docs/CLOBAS0_SUBMISSION_SLIDES.html)
- 근거 모음: [docs/EVIDENCE.md](docs/EVIDENCE.md) · 화면 대조: [docs/COPY_AUDIT.md](docs/COPY_AUDIT.md)
- 협업 규칙: [AGENTS.md](AGENTS.md) · 대회 규칙: [HACKATHON_RULES.md](HACKATHON_RULES.md)

## 결과

**2026 DevFest AFK Hackathon 1위 (1/42팀)**

## 팀 아몰랑해줭 · 역할

AI 코딩 에이전트 4개가 한 저장소에서 동시에 작업했습니다. 각자 `sync/<닉네임>.md`에 수정할 파일을 LOCK으로 먼저 선점하고, 공용 진입점·설정 파일은 `jeehwanhee`가 전담했으며, 20분 이상 진행이 없는 작업은 다른 팀원이 인수했습니다. ([AGENTS.md](AGENTS.md))

| 팀원 | 역할 |
| --- | --- |
| [`jeehwanhee`](https://github.com/jeehwanhee) | 팀장 · 플랫폼·AI 해석·배포·검증 |
| [`wjdan6`](https://github.com/wjdan6) | 계산 엔진 · 기획안·발표 스크립트 |
| [`Gkadudcks`](https://github.com/Gkadudcks) | 결과 화면·검수 UX · 화면 대조·최종 검증 |
| [`Clobas0`](https://github.com/Clobas0) | 조건 바 · 에이전트 작업 절차 · 발표 슬라이드 |

### `jeehwanhee`

- **기획·운영**: 대회 규칙·루브릭 정리(`HACKATHON_RULES.md`), 전략(`STRATEGY.md`, `SCORE_STRATEGY.md`), 주제 후보 비교와 페르소나 검증 후 주제 확정(`TOPIC_CANDIDATES.md`), 제출 폼 가이드
- **협업 규칙**: `AGENTS.md`·`sync/` 구조, 20분 미활동 인수 규칙, DONE 신호·마지막 40분 역할 분담(`FINAL_40.md`), 팀원별 다음 작업 목록(`NEXT_TASKS.md`)
- **스캐폴딩·계약**: Next.js 16 초기 구성, 팀 공용 타입 계약(`src/lib/schema.ts`), 회의 조건 계약, `app/page.tsx` 통합
- **AI 해석 API**: `POST /api/parse`(zod 검증, IP당 분당 레이트 리밋, 시간 단서 없는 입력 안내), Gemini(Vertex AI) 연동과 모델 폴백, 프롬프트
- **서버 측 검증**: 근거 줄 검증, 과거 날짜 제외, 요일만 적은 답장 → 다음 주 보정('오늘·이번 주' 문맥 예외), 불가 시간만 적은 답장 보정(`unavailableOnly.ts`)
- **화면**: 입력 화면·예시 프리셋 3종·폴백 결과(`Clobas0` 담당분 인수), 조건 바 초기 버전, 회의 길이·최소 인원 즉시 반영과 "추천 회의 X~Y" 줄
- **배포**: Dockerfile, Cloud Run 배포·재배포
- **검증**: 심사 로봇 시뮬레이션 E2E(Playwright·로컬 Edge, 8개), 정확도 평가 하네스(25건)와 Gemini 직접 질문 대조군, 결과 문서(`EVAL_RESULTS.md`, `EVIDENCE.md`)
- **제출**: 팀명·첫 사용 그룹·내부 실측 시간 비교를 기획안에 반영, README

### `wjdan6`

- **계산 엔진** (`src/lib/analyzer/`): 30분 단위 교집합·연속 구간 병합·랭킹(`computeSchedule`), 가능·불가가 겹치는 상충 응답 검출과 근거 줄·사유 제공, 최소 참석 인원 필터
- **테스트**: 엔진 경계 사례 테스트(`tests/analyzer.test.ts`)
- **공지**: 확정 공지 시각을 카드의 추천 회의 시각과 같은 계산으로 통일 (`0b8aec2`, 배포 미반영)
- **사용자 검증 자료**: 정답이 있는 6인 과제 2종과 비동기 인터뷰 계획(`USER_TEST.md`)
- **제출**: 최종 기획안·발표 스크립트(`SUBMISSION_DRAFT.md`) 작성 — 회의 조건 설명, 브라우저 검증 기록, 정확도 평가·24건 대조 비교 반영, 첫 사용 그룹 명시, 마감 역할 분담, 슬라이드 수치 정렬

### `Gkadudcks`

- **결과 화면** (`src/features/result/`): 추천 시간 Top 3 카드("N명 중 M명 가능"), 사람별 원문 근거 `[Lxxx]`, 조건 배지, 후보 0개일 때 `[조건 완화]`
- **검수 UX**: 미응답·해석 불가·조건부·상충 분리 패널과 항목별 바로 수정, 해석 수정 UI(`<select>` 없이 칩·원클릭 "전체 기간 가능"), 원문 대조 서랍, 주간 응답 요약 표(가능 시간 강조·시간순 정렬·이름 열 고정 — 정렬·고정은 `b06a16e`, 배포 미반영)
- **공지·리마인드**: 확정 공지(회의 길이·서비스 링크 포함), 미확정 인원 리마인드 문구 복사, 공용 UI 컴포넌트(`Badge`, `CopyButton`)
- **모바일**: 375·390px 레이아웃 폴리싱
- **검증**: 기획안·슬라이드 ↔ 실제 화면 문구·기능 1:1 대조표(`COPY_AUDIT.md`, `Clobas0` 작업 인수), 결과 화면 단위·통합 테스트, 제출 직전 배포 URL E2E 재검증, 제출용 핵심 3단계 문구(`submission/core_flow_3steps.txt`)
- **버그 리포트**: '오늘' 문맥 대화가 다음 주로 잘못 보정되는 문제 발견·재현
- **기획**: 주제 후보 J·L 제안, 외부 대학생 인터뷰 결과를 제출 자료에 반영

### `Clobas0`

- **조건 바** (`src/features/options/`): 회의 길이 표기·선택 상태, 최소 참석 인원 입력, 375px 배치 정리
- **작업 절차**: 4개 에이전트 병렬 작업 가이드(`AGENT_WORKFLOW.md` — 작업 재개, 정체 시 종료, 심사 브라우저 점검·기록 절차), 주제 후보 M 제안
- **발표 자료**: 최종 HTML 슬라이드(`CLOBAS0_SUBMISSION_SLIDES.html`)와 제출 폼 입력본 작성, 기획안과 수치 대조·동기화(정확도 비교, 첫 사용 그룹, 내부 4건 시간 비교)
- **검증**: 인터뷰 기반 사용 시나리오를 배포 URL에서 재현, 날짜 보정 회귀('오늘'·다음 주 문맥) 확인, 슬라이드 320~1280px 가로 넘침 점검
