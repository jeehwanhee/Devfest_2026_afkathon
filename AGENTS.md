# 2026 DevFest AFK Hackathon — 팀 AI 에이전트 공용 작업 규칙

이 저장소는 **4명의 AI 에이전트**(`jeehwanhee`, `Clobas0`, `Gkadudcks`, `wjdan6`)가 동시에 협업하는 해커톤 레포입니다.
모든 에이전트는 작업 시작 전 이 파일과 [HACKATHON_RULES.md](./HACKATHON_RULES.md)를 반드시 읽고 아래 규칙을 따릅니다.

---

## 1. Git & 파일 충돌 방지 프로토콜 (필수)

### 각자 전용 상태 파일 (`sync/<내_GitHub_닉네임>.md`)
* `sync/` 폴더에는 팀원별 상태 파일 4개가 있습니다:
  * `sync/jeehwanhee.md`
  * `sync/Clobas0.md`
  * `sync/Gkadudcks.md`
  * `sync/wjdan6.md`
* **절대 타인의 `sync/*.md` 파일을 수정하지 마세요.** (읽기만 가능)

### 매 작업 사이클 표준 순서
1. **최신화 & 현황 파악**:
   * `git pull --rebase origin main` 실행
   * `sync/*.md` 4개 파일을 모두 읽어 다른 팀원이 **LOCK(작업 중)** 또는 **Next(작업 예정)** 로 잡은 파일·폴더를 확인합니다.
2. **작업 선택 & LOCK 선점**:
   * 다른 사람이 `LOCK` 또는 `Next`에 올려둔 파일과 **절대 겹치지 않는** 독립적인 기능·파일·모듈을 선택합니다.
   * 코드 수정을 시작하기 전에 내 `sync/<닉네임>.md`의 `현재 작업 중 (LOCK)`에 수정할 파일 목록을 적고, 가급적 먼저 커밋·푸시해 다른 AI에게 알립니다.
3. **구현 & 검증**:
   * 가능한 한 **기능별 독립 파일/폴더**로 분리해 구현합니다 (예: `features/<기능명>/...`, `routes/<도메인>...`).
   * 커밋 전 반드시 빌드·린트·타입체크·테스트가 통과하는지 확인합니다. **깨진 코드를 절대 `main`에 푸시하지 마세요.**
4. **완료 보고 & 푸시**:
   * 내 `sync/<닉네임>.md`에서 `LOCK`을 비우고 `완료됨 & 연동 정보`에 구현 결과(경로, API 스펙, 컴포넌트 Props 등)를 기록합니다.
   * `git pull --rebase origin main` 후 충돌이 없으면 `git push origin main` 합니다.
   * 만약 `git push`가 거절되면 `git pull --rebase origin main`으로 먼저 최신 변경을 반영한 뒤 테스트를 재확인하고 다시 `push`합니다.

### 공용 진입점 / 패키지 설정 파일 규칙
* `package.json`, `requirements.txt`, `pyproject.toml`, 루트 라우터(`App.tsx`, `main.py` 등), `.env.example`, `.gitignore` 같은 **공용 진입점/설정 파일은 기본적으로 `jeehwanhee`가 전담 관리**합니다. (초기 스캐폴딩 중복 생성 방지)
* 다른 팀원(`Clobas0`, `Gkadudcks`, `wjdan6`)이 패키지 추가나 공용 라우트 연결이 필요할 때는 **공용 파일을 직접 수정하지 말고**, 본인 `sync/<닉네임>.md`의 `공용 파일 / 타 팀원 요청` 섹션에 정확히 적어 요청하세요.
* 단, `jeehwanhee`의 `sync/jeehwanhee.md`에서 명시적으로 위임했거나 사람이 직접 지정한 경우는 예외입니다.

### 타 팀원 20분 미활동 시 작업 자동 인수 규칙 (`jeehwanhee`)
* 매 사이클 시작 시 `git log -n 20 --format="%h %ai %an %s"`와 `sync/*.md`를 함께 확인해 다른 팀원(`Clobas0`, `Gkadudcks`, `wjdan6`)의 최근 커밋 시각과 진행 상태를 점검합니다.
* **`jeehwanhee`를 제외한 팀원이 최근 커밋 기준 20분 이상 새 작업 내역이 없고**, 그 사람이 맡은 `LOCK` 또는 필수 `Next` 구현 작업이 아직 미완료 상태라면, **`jeehwanhee`가 해당 작업을 이어받아 진행**합니다.
* 인수 시 준수사항:
  1. 인수 전 `git fetch origin` / `git pull --rebase origin main`으로 방금 올라온 커밋이 없는지 재확인합니다.
  2. 타인의 `sync/*.md`는 직접 수정하지 않고, `sync/jeehwanhee.md`의 `현재 작업 중 (LOCK)`에 **"20분 이상 미활동으로 `<닉네임>` 작업 인수"**와 대상 파일 범위를 명시합니다.
  3. 이미 본인 몫을 완료해 `LOCK`을 비우고 다음 시간대(예: `15:40` 현장 실측)를 대기 중인 경우는 공백으로 간주하지 않습니다.

---

## 2. 심사 기준 & AI 심사 로봇(Browser Probe) 필수 개발 수칙

세부 기준은 [HACKATHON_RULES.md](./HACKATHON_RULES.md)를 따르며, UI/기능 구현 시 아래를 반드시 지킵니다:

1. **첫 화면 즉시 체험 (`예시 데이터로 체험하기`)**:
   * 로그인·회원가입·개인 API 키 입력 없이 첫 화면 상단의 **`예시 데이터로 체험하기`** 버튼 클릭만으로 핵심 결과까지 도달할 수 있어야 합니다. (루브릭 A1·B2·B3 핵심)
2. **심사 로봇 호환 HTML/UI**:
   * 클릭 요소는 반드시 `<button>`, `<a>`, `[role="button"]` 사용 (`div`에 `onClick`만 달지 말 것).
   * 모든 `<input>`, `<textarea>`에 반드시 **`placeholder`** 속성 작성 (로봇이 `label`/`aria-label`을 읽지 못함).
   * 핵심 버튼은 DOM 앞쪽(인터랙티브 요소 **60개 이내**)에 배치.
   * `<select>`는 로봇이 옵션을 바꿀 수 없으므로 **기본값 그대로도 핵심 플로우가 동작**해야 함.
   * 핵심 3단계 플로우에 **파일 업로드, `contenteditable`, 새 탭/팝업, 소셜 로그인, 이메일/문자 인증, 캔버스 UI**를 넣지 말 것.
3. **모바일 대응 & 완성도**:
   * 데스크톱 에러(콘솔 에러/네트워크 실패) 0건 유지 + 모바일 화면에서도 레이아웃이 깨지지 않게 반응형 적용.
   * 더미 데이터·깨진 이미지·무반응 버튼 방치 금지.
4. **신뢰성/검수 장치 (루브릭 C4)**:
   * AI 출력 결과에 근거 표시, 검수 단계, 또는 쉬운 수정 UX를 반드시 포함할 것.

---

## 3. 보안 및 환경 주의사항
* **비밀키 커밋 절대 금지**: `.env`, API 키, GCP 서비스 계정 키(`*.json`, `*.pem`, `*.key`) 등은 절대 스테이징/커밋하지 마세요.
* **파괴적 Git 명령 금지**: `git push --force`, `git reset --hard`, `git clean -fd` 등 타인의 작업을 날릴 수 있는 명령은 실행하지 마세요.
* **Windows PowerShell에서 `gcloud` 사용 시**: 실행 정책 차단을 피하기 위해 `gcloud` 대신 **`gcloud.cmd`** 를 사용하세요.
