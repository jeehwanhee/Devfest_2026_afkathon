# 기획안·발표자료 ↔ 실제 화면 문구·기능 1:1 대조표 (A3·A4 검수)

> 작성: `Gkadudcks` (20분 이상 미활동으로 `Clobas0`의 [SCORE_STRATEGY.md](./SCORE_STRATEGY.md) §3 작업 인수)
> 최종 대조 커밋: `e4800bc` · 배포 검증 URL: https://schedule-finder-188281510231.asia-northeast3.run.app
> 대상: `app/page.tsx`, `src/features/input/InputPanel.tsx`, `src/features/options/ConditionsBar.tsx`, `src/features/result/**`, `docs/SUBMISSION_DRAFT.md`, `docs/SUBMISSION_SLIDES.html`

---

## 1. 핵심 흐름 3단계(Core Flow) 버튼·결과 문구 1:1 대조

| 단계 | 제출 문서([SUBMISSION_DRAFT.md](./SUBMISSION_DRAFT.md) · [SUBMISSION_SLIDES.html](./SUBMISSION_SLIDES.html)) | 실제 화면 코드 위치 및 문구 | 일치 여부 |
| --- | --- | --- | --- |
| 1단계 버튼 | `[예시 데이터로 체험하기]` | `InputPanel.tsx:48` — `예시 데이터로 체험하기` (DOM 인터랙티브 1번째) | ✅ 완전 일치 |
| 1단계 결과 | 입력칸에 팀플 단톡방 답장 6명분이 채워진다 | `InputPanel.tsx:36` + `presets.ts:55-63` — `민지/준호/서연/도윤/하은/지훈` 6명분 입력 | ✅ 완전 일치 |
| 2단계 버튼 | `[가능한 시간 찾기]` | `InputPanel.tsx:106` — `가능한 시간 찾기` | ✅ 완전 일치 |
| 2단계 결과(카드 수) | 추천 시간 3개가 나타나고 | `analyzer/index.ts:186` (`topK = 3`) + `ResultView.tsx:157` | ✅ 완전 일치 |
| 2단계 결과(첫 카드 인원) | 첫 카드에 `6명 중 6명 가능` | `CandidateCard.tsx:65-67` — `{candidate.total}명 중 {candidate.availableNames.length}명 가능` | ✅ 완전 일치 |
| 2단계 결과(근거 답장) | 사람별 근거 답장이 보인다 | `CandidateCard.tsx:86-113` — `aria-label="사람별 근거 답장"`, `[L002] “...”` | ✅ 완전 일치 |
| 3단계 버튼 | 첫 카드의 `[공지 문구 복사]` | `CandidateCard.tsx:120` — `공지 문구 복사` (DOM 인터랙티브 15번째 / 60개 이내) | ✅ 완전 일치 |
| 3단계 결과 | `복사됨` 표시와 확정 공지 문구가 화면에 보인다 | `CandidateCard.tsx:128-135` — `role="status"` 배지 `복사됨` + `<pre className="announce">` | ✅ 완전 일치 |

---

## 2. 기획안·슬라이드 기능 목록 ↔ 실제 화면 구현 대조 (A3 감점 방지)

| 기획안·슬라이드 기재 기능 | 실제 화면 구현 및 위치 | 배포 반영 상태 | 판정 |
| --- | --- | --- | --- |
| 로그인·API 키 없이 즉시 체험 | `app/page.tsx` + `InputPanel.tsx` (서버 Vertex AI ADC 사용) | rev 00007 반영 | ✅ 구현 확인 |
| 30분 단위 비교 · 기본 회의 길이 60분 · 확정→조건부→이른 시간 정렬 | `src/lib/analyzer/index.ts` | rev 00007 반영 | ✅ 구현 확인 |
| 회의 길이 선택 (`30분 / 1시간 / 1시간 30분 / 2시간`) | `ConditionsBar.tsx:35-45` (`<button aria-pressed>`) | rev 00007 반영 | ✅ 구현 확인 |
| 최소 참석 인원 조정 (`과반` / `전원` / 숫자 입력) | `ConditionsBar.tsx:52-74` (`placeholder="예: 3"`) | rev 00007 반영 | ✅ 구현 확인 |
| 조건 변경 시 AI 재호출 없이 즉시 재계산 | `app/page.tsx:28-34` (`useMemo(computeSchedule)`), 375px Edge 확인(`/api/parse` 1회) | rev 00007 반영 | ✅ 구현 확인 |
| 불가·근거 부족·조건부·상충 응답 구분 표시 | `CandidateCard.tsx:72-84` + `UnresolvedPanel.tsx:51-162` | rev 00007 반영 | ✅ 구현 확인 |
| 사람별 원문 근거 `[Lxxx]` 확인 & 인라인 해석 수정 후 즉시 재계산 | `PersonEditorList.tsx` (`해석 수정` → `수정 반영 및 재계산`, `onEditPerson`) | rev 00007 반영 | ✅ 구현 확인 |
| 공지 문구 하단 공유 링크(B4 바이럴) | `announcement.ts:39-42` (`shareUrl`) | rev 00007 반영 | ✅ 구현 확인 |
| 조건 배지(`1시간 · 3명 이상`), 후보 0개 `[조건 완화]`, 공지 회의 길이 반영 | `ResultView.tsx:86-90, 129-155`, `announcement.ts:18-24` (`a81d530`) | ✅ 최신 Cloud Run 배포 및 E2E 6/6 + 375px 실측 확인 | ✅ 구현·배포 확인 |
| 미응답·해석불가·조건부·상충 `확인 리마인드 복사` & 접이식 원문 대조·주간 표 | `UnresolvedPanel.tsx:164-182`, `TranscriptDrawer.tsx`, `WeeklySummaryDrawer.tsx` | ✅ 최신 Cloud Run 배포 및 375px 클릭 확인 | ✅ 구현·배포 확인 |

> **A3 핵심 결론**: 기획안에 적혀 있는데 화면에 없는 **미구현 기능은 0건**이며, 최신 코드(`a81d530`)까지 Cloud Run 배포 URL에서 실제 Gemini 응답(`source: "llm"`)으로 6/6 E2E 및 375px 모바일 검증을 모두 통과했습니다.

---

## 3. D 방어(주제 적합성) 및 Browser Probe 규칙 점검

- **D 방어 금칙어 스캔** (`app/*.tsx`, `src/features/**`, `src/data/samples/**`, `docs/SUBMISSION_DRAFT.md`, `docs/SUBMISSION_SLIDES.html`):
  - `'친구'`, `'약속'`, `'술자리'`, `'회식'`, `'모임'` 검색 결과 **0건** → 전 영역이 `팀플·스터디·동아리 회의 일정 확정`으로 통일됨.
- **Browser Probe UI 점검**:
  - 모든 `<input>` / `<textarea>`에 `placeholder` 존재 (`InputPanel`, `ConditionsBar`, `ResultView`, `PersonEditorList` 전부 확인).
  - `<select>` 0개, `<div onClick>` 0개, 새 탭(`target="_blank"`) 0개, 파일 업로드 0개.
  - Core flow 기준 첫 `[공지 문구 복사]` 버튼이 DOM 인터랙티브 **15번째 / 총 28개** (60개 제한 대비 여유).

---

## 4. 어색한 카피·문서 불일치 수정 제안 (우선순위 순)

### ✅ 완료된 필수 항목 (`452d38d` · 최신 Cloud Run 배포 확인)
1. **외부 현장 실측 잔존 문구 교체 (`docs/SUBMISSION_DRAFT.md`, `docs/SUBMISSION_SLIDES.html`)**:
   - ✅ `wjdan6` (`452d38d`)가 공개 설문 2건(이대학보 2004·서울여대학보 2011) + 자동 평가 12/12 + Gemini 직접 질문 대조군 30/36 + 미측정 명시로 교체 완료.
2. **최신 코드(`a81d530`) Cloud Run 재배포 및 배포 URL E2E 재확인**:
   - ✅ 배포 URL(`https://schedule-finder-188281510231.asia-northeast3.run.app`)에서 `npm.cmd run test:e2e` **6/6 통과 (23.6초, Core flow 6.0초, `source: "llm"`)** + **375px 모바일** 조건 배지·`[L002]` 근거·공지 복사(회의 길이+공유 링크)·리마인드 복사·인라인 수정 재계산(`/api/parse` 1회, 가로 넘침 0px, 콘솔 에러 0건) 전부 확인 완료.

### 🟡 선택 (일관성·완성도 보강 — UI 동결 원칙상 치명적이지 않으면 유지 가능)
3. **서비스명 표기 통일 (`app/page.tsx:74`, `app/layout.tsx:5`)**:
   - 현재 화면 `<h1>` / `<title>`: `팀플·스터디 일정 확정기`
   - 현재 기획안·슬라이드 제목: `팀플·스터디·동아리 회의 일정 확정기`
   - 제안: 기획안과 동일하게 `팀플·스터디·동아리 일정 확정기`로 맞추거나, 기획안 본문에서도 약칭 표기를 명시해 일관성 유지 (Core flow 버튼 문구가 아니므로 E2E 영향 없음).
4. **기획안 C2·C4 문장 보강 (`docs/SUBMISSION_DRAFT.md`)**:
   - 실제 화면에 이미 구현된 **`확인 리마인드 복사`**, **`원문 답장 줄 번호 보기`**, **후보 0개 시 `[조건 완화]`**는 Core flow(3단계) 밖 추가 기능으로 짧게 언급하되, C4 핵심 근거는 **Core flow 안에서 바로 보이는 `[Lxxx]` 원문 근거·조건부/확인 필요 분리·자동 평가 12/12** 중심으로 기술 ([SCORE_STRATEGY.md](./SCORE_STRATEGY.md) §2 #2 준수).
5. **로딩 버튼 문구 참고 (`InputPanel.tsx:106`)**:
   - 대기 시 `가능한 시간 찾기`, 요청 중 `계산 중…` + 3단계 진행 안내(`답장을 사람별로 해석하는 중… (AI)` → `근거 줄을 확인하는 중…` → `모두 가능한 시간을 계산하는 중…`) — 자연스럽고 문제없음(변경 불필요).
