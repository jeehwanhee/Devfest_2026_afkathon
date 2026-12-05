# 팀플·스터디 일정 확정기

> 2026 DevFest AFK Hackathon · 팀 **아몰랑해줭** (`jeehwanhee` · `Clobas0` · `Gkadudcks` · `wjdan6`)

단톡방에 쌓인 "화목 저녁 7시 이후", "수요일은 알바라 안 돼", "불가: 화 11:00~15:00" 같은 답장을 **그대로 붙여넣으면**, 모두가 모일 수 있는 회의 시간을 찾아 주고 확정 공지 문구까지 만들어 주는 웹 서비스입니다.

- **배포 URL**: https://schedule-finder-188281510231.asia-northeast3.run.app
- 로그인·설치·API 키 없이 바로 사용할 수 있습니다.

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

## 검증 결과 (2026-12-05)

| 항목 | 결과 | 상세 |
| --- | --- | --- |
| 정확도 (정답 고정 단톡 25건) | **서비스 25/25** vs Gemini 직접 질문 63/75 (84%) | [docs/EVAL_RESULTS.md](docs/EVAL_RESULTS.md) |
| 브라우저 E2E (배포 URL, Edge) | **8/8** — 핵심 3단계, 모바일 390px, 콘솔 에러 0, 해석 수정 재계산, 조건 즉시 반영 등 | [e2e/](e2e/) |
| 단위 테스트 | 63개 통과 | [tests/](tests/) |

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
| `GEMINI_API_KEY` | Google AI Studio 키 (방법 1) |
| `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION=global` | Vertex AI + ADC (방법 2, 배포 기본값). 로컬은 `gcloud auth application-default login` 필요 |

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run typecheck` · `npm test` · `npm run build` | 타입 체크 · 단위 테스트 · 빌드 |
| `npm run test:e2e` | 배포 URL E2E (`BASE_URL=http://localhost:3000` 으로 로컬 대상) — 로컬 Edge 사용 |
| `npm run eval` | 배포 API 정확도 평가 → `docs/EVAL_RESULTS.md` 갱신 (`EVAL_URL` 로 대상 변경) |
| `npm run eval:baseline` | 범용 AI 직접 질문 대조군 (로컬 ADC 필요) |

## 배포 (Cloud Run)

```bash
gcloud run deploy schedule-finder --source . --region asia-northeast3 --project <PROJECT_ID> \
  --allow-unauthenticated --min-instances 1 --memory 512Mi \
  --set-env-vars "GOOGLE_CLOUD_PROJECT=<PROJECT_ID>,GOOGLE_CLOUD_LOCATION=global"
```

- Windows PowerShell에서는 `gcloud.cmd` 사용
- 심사 후 비용 절감: `--min-instances 0` 으로 업데이트

## 제출 자료

- 제출 원고(기획안·발표 스크립트): [docs/SUBMISSION_DRAFT.md](docs/SUBMISSION_DRAFT.md)
- 발표 자료: [docs/CLOBAS0_SUBMISSION_SLIDES.html](docs/CLOBAS0_SUBMISSION_SLIDES.html)
- 근거 모음: [docs/EVIDENCE.md](docs/EVIDENCE.md) · 화면 대조: [docs/COPY_AUDIT.md](docs/COPY_AUDIT.md)
- 협업 규칙: [AGENTS.md](AGENTS.md) · 대회 규칙: [HACKATHON_RULES.md](HACKATHON_RULES.md)
