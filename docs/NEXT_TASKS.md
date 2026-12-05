# 다음 할 일 (2026-12-05 기준, 작성: `jeehwanhee`)

> 배포 URL: https://schedule-finder-188281510231.asia-northeast3.run.app
> 사양: [TOPIC_CANDIDATES.md §10](./TOPIC_CANDIDATES.md) · 운영: [AGENT_WORKFLOW.md](./AGENT_WORKFLOW.md) · 제출: [SUBMISSION_FORM.md](./SUBMISSION_FORM.md)

---

## 0. 현재 상태

| 영역 | 상태 | 담당 |
| --- | --- | --- |
| 기본 구조·계약(`schema.ts`)·API `/api/parse`·Gemini(Vertex)·Cloud Run 배포·레이트 리밋 | ✅ 완료 (응답 4.8~6.2초, 5/5 실제 AI 응답) | `jeehwanhee` |
| 계산 엔진(교집합·랭킹·충돌 감지) + 테스트 | ✅ 완료 | `wjdan6` |
| 실측 과제(`USER_TEST.md`)·제출 초안·HTML 슬라이드 초안 | ✅ 초안 완료, 숫자 대기 | `wjdan6` |
| 입력 화면 개선 + 프리셋 3종 | ✅ 완료 (사람 지시로 `jeehwanhee` 인수) | `Clobas0` |
| 결과 화면 (근거·수정·충돌·리마인드) | ✅ 완료·배포 (rev 00005) | `Gkadudcks` |
| 배포 사이트 3단계 실클릭 검증 | ✅ E2E(Edge 헤드리스)로 데스크톱·모바일 통과 (rev 00006) | `jeehwanhee` |

**아직 빠진 핵심 (C4 신뢰성 점수와 직결)**: ① 사람별 해석 **수정 → 즉시 재계산** UI ② **충돌 답장** 표시 ③ **미응답자 리마인드** 문구.

---

## ★ 신규: 최소 참석 인원 + 회의 길이 버튼 (2026-12-05 결정)

**목표**: 사용자가 "몇 명 이상 모이면 OK"와 "회의 길이"를 정하면 **AI 재호출 없이 즉시 재계산**. 기본값만으로도 Core flow(목 19~21시 6/6)는 그대로.

| 결정 사항 | 값 |
| --- | --- |
| 회의 길이 | 버튼 4개 `30분 / 1시간 / 1시간 30분 / 2시간`, 기본 **1시간** (`<select>` 금지 → `<button aria-pressed>`) |
| 최소 참석 인원 | `placeholder` 있는 숫자 입력 + `[과반]` `[전원]` 버튼, 기본 **과반(ceil(전체/2))**, 범위 1~전체 |
| 인원 기준 | **확정 가능 + 조건부 가능** 인원 ≥ 최소 인원 (모름·불가는 제외) |
| 후보 없음 | "N명 이상 모이는 시간이 없어요" + `[조건 완화]` 버튼 → 최소 인원 1 감소 |
| 위치 | 결과 바로 위 조건 바 (결과가 나온 뒤 표시) |

**데이터 흐름**: `ConditionsBar`(값 변경) → `page.tsx` 상태 `MeetingConditions` → `computeSchedule(people, { minMinutes, minAttendees })` → `ResultView`(`conditions` 표시, 빈 결과면 `onRelaxConditions`)

### 계약 (✅ `jeehwanhee` 푸시 완료 — `src/lib/schema.ts`, 기존 코드 호환)
- `ScheduleOptions.minAttendees?: number`
- `MeetingConditions { minMinutes; minAttendees }`, `MEETING_LENGTH_CHOICES = [30, 60, 90, 120]`, `DEFAULT_MEETING_MINUTES = 60`
- `ConditionsBarProps { value; total; onChange }` → `src/features/options/ConditionsBar.tsx` (default export)
- `ResultViewProps.conditions?`, `ResultViewProps.onRelaxConditions?` (선택 prop)

### 담당별 할 일
| 담당 | 할 일 | 파일 | 완료 기준 |
| --- | --- | --- | --- |
| `jeehwanhee` | ✅ 계약 추가, `page.tsx` 상태·재계산 연결, 동작하는 `ConditionsBar` 초기 버전 | `schema.ts`, `app/page.tsx`, `src/features/options/ConditionsBar.tsx`(초기) | ✅ 빌드·테스트 통과 |
| `jeehwanhee` | 4명 반영 후 재배포 + Core flow·조건 변경 실클릭 확인 | — | 기본값으로 6/6 유지, 2시간·전원 선택 시 결과 변화 확인 |
| **`wjdan6`** | 엔진에 `minAttendees` 필터 구현 (확정+조건부 ≥ N), 잘못된 값(0·음수·소수·전체 초과) 처리, 30/90/120분 경계 테스트 | `src/lib/analyzer/**`, `tests/**` | 예시: 2시간이면 목 19~21시 6/6 유지, 전원(6)+2시간 외 후보 없음 등 테스트 |
| **`Clobas0`** | `ConditionsBar` 디자인·모바일 정리 (초기 버전 위에서 개선), 버튼 문구 고정 | `src/features/options/**` | 375px에서 한 화면에 정렬, `aria-pressed` 상태 표시 |
| **`Gkadudcks`** | 결과 상단에 "1시간 · 3명 이상" 조건 표시, 후보 0개일 때 안내 + `[조건 완화]` 버튼(`onRelaxConditions`), 공지 문구에 회의 길이 반영 | `src/features/result/**` | 조건 바꾸면 카드·공지 즉시 갱신 |
| **`wjdan6`** | 기획안 기능 목록·Core flow 문서에 "회의 길이·최소 인원 조건 즉시 재계산" 추가 (구현 확인 후) | `docs/SUBMISSION_DRAFT.md` | 화면과 문구 일치 |

> ⚠️ 엔진(`wjdan6`)이 `minAttendees`를 구현하기 전까지는 인원 조건이 무시됨(길이 버튼은 이미 동작). Core flow 문구는 변경 없음.

---

## 1. 지금 라운드 — 우선순위 순

### 🔴 P0 (없으면 감점)
| # | 할 일 | 담당 | 완료 기준 |
| --- | --- | --- | --- |
| 1 | 결과 카드에 사람별 해석 **[수정]** 칩/버튼 → `onEditPerson` 호출 → 결과 즉시 재계산 | `Gkadudcks` | 수정 후 "6명 중 N명"이 바로 바뀜. `<select>` 금지, `<button>`·`placeholder` 있는 `<input>`만 |
| 2 | `unresolved.conflicts` 표시 (사람·근거 줄·이유) + `unknownNames` 표시 | `Gkadudcks` | 충돌 답장이 있으면 카드 아래 "확인 필요"에 줄번호와 함께 보임 |
| 3 | 입력 화면 개선본 + 프리셋 3종 푸시 (메인 프리셋 문구는 현재 6명 예시 유지 — 정답 고정) | `Clobas0` | `[예시 데이터로 체험하기]`가 첫 화면 최상단 첫 번째 버튼 |
| 4 | 새 프리셋을 API 폴백에 연결 (`src/data/samples` → `app/api/parse/route.ts`) 후 재배포 | `jeehwanhee` | 모든 프리셋이 AI 실패 시에도 결과 표시 |
| 5 | 통합 후 배포 URL에서 **Core flow 3단계 실클릭** (데스크톱 + 모바일 375px), 콘솔 에러 0건 | `jeehwanhee` | 3단계 모두 성공, 결과를 sync에 기록 |

### 🟡 P1 (점수 상승)
| # | 할 일 | 담당 |
| --- | --- | --- |
| 6 | 미응답자·조건부 응답자 **리마인드 문구 복사** 버튼 (공지 복사와 같은 "복사됨" 패턴) | `Gkadudcks` |
| 7 | 결과 상단에 "AI 해석 + 코드 계산" 근거 설명 한 줄, 폴백 시 배지 유지 | `Gkadudcks` |
| 8 | 공지 문구 하단에 서비스 링크 1줄 (B4 바이럴) | `Gkadudcks` |
| 9 | 입력칸 위 "단톡방 인원 이름" 입력(선택, placeholder 필수) → `members`로 미응답자 감지 | `Clobas0` (+ API는 이미 지원) |
| 10 | 로딩 5~6초 동안 진행 문구 ("답장 해석 중… → 시간 계산 중…") | `Clobas0` |

---

## 2. 20분 점검 시간 — 현장 실측 (★ 가장 중요)

`wjdan6`의 [USER_TEST.md](./USER_TEST.md) 과제 사용.

- [ ] 팀 외부 참가자 **3~5명** 확보 (대학생/개발자 구분 기록)
- [ ] 그룹: ① 수작업 → 도구 ② **ChatGPT 직접 사용** → 도구 (각 2~3명, 노트북 3대 병렬)
- [ ] 지표: 소요 시간(초), 정답 여부, 놓친 사람 수
- [ ] 빈도 질문(과거 행동만): "지난 2주간 단톡에서 일정 잡은 횟수 / 1회 걸린 시간"
- [ ] 불편점 메모 → 3회차 수정 목록
- [ ] 결과를 `USER_TEST.md`에 즉시 기록 (누가·몇 명·제한 시간·정답 기준)

---

## 3. 마지막 라운드 — 제출 준비

| # | 할 일 | 담당 |
| --- | --- | --- |
| 11 | 실측 숫자로 기획안(≤8,000자)·스크립트(≤4,000자)·HTML 슬라이드 확정. **구현된 기능만** 기재 | `wjdan6` |
| 12 | Core flow 3단계 문구 = 실제 버튼 문구 한 글자까지 일치 확인 | `wjdan6` + `jeehwanhee` |
| 13 | 현장 피드백 반영, 더미 텍스트·무반응 버튼·모바일 깨짐 0건 | `Clobas0` · `Gkadudcks` |
| 14 | 최종 재배포 + 시크릿 창/모바일 완주 + 콘솔 에러 0건 | `jeehwanhee` |
| 15 | **팀 이름 합의** (제출 후 변경 불가), 소개 영상 녹화 | 전원 |
| 16 | **17:20까지 제출** (제출 후 수정 불가) | 전원 |

### Core flow 3단계 초안 (제출 폼 03)
1. 첫 화면 상단 [예시 데이터로 체험하기]를 누른다 → 입력칸에 팀플 단톡방 답장 6명분이 채워진다
2. [가능한 시간 찾기]를 누른다 → 추천 시간 Top 3 카드가 나타나고 첫 카드에 "6명 중 6명 가능"과 사람별 근거 답장이 표시된다
3. 첫 카드의 [공지 문구 복사]를 누른다 → "복사됨" 표시와 함께 확정 공지 문구가 화면에 보인다

> 버튼 문구를 바꾸면 반드시 이 초안과 `SUBMISSION_DRAFT.md`도 같이 고칠 것.

---

## 4. 공통 규칙 리마인드
- 남의 LOCK 파일 수정 금지, 공용 파일(`package.json`, `app/**`, `schema.ts`)은 `jeehwanhee`에게 sync로 요청
- 푸시 전 `npm run typecheck` · `npm test` · `npm run build` 통과 필수
- 클릭 요소는 `<button>`/`<a>`만, 입력에는 `placeholder`, `<select>`·새 탭·업로드 금지
