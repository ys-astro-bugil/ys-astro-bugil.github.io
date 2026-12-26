# Astro AI 설정 안내

## 구조

| 부분 | 위치 | 배포하는 곳 |
|---|---|---|
| 화면 (파일 분석 · Python 실행 포함) | `programs/astro-ai/` | GitHub Pages (사이트와 함께) |
| AI 서버 (권한 확인 · 모델 호출 · 검색) | `backend/astro-ai/` | Cloudflare Workers |

**Cloudflare에서 할 일은 Worker 하나를 올리는 것뿐임.**
도메인 이전(`kro.kr`), DNS 설정, 결제, D1 · KV · R2 만들기는 **모두 필요 없음**. AI 연결(`env.AI`)은 `wrangler.toml`에 이미 적혀 있어 자동으로 붙음.

## 1. Cloudflare Worker 배포 (처음 한 번, Windows 기준)

1. https://dash.cloudflare.com/sign-up 에서 무료 가입하고 이메일 인증을 함.
2. https://nodejs.org 에서 **LTS** 버전을 설치함.
3. 탐색기에서 `backend\astro-ai` 폴더를 열고, 주소창에 `powershell` 입력 후 Enter.
4. 한 줄씩 실행함.
   ```
   npm install
   npx wrangler login
   npx wrangler deploy
   ```
   - `login`: 브라우저가 열리면 **Allow**를 누름.
   - `deploy`: `workers.dev` 하위 도메인을 만들겠냐고 물으면 `y` 후 원하는 이름(예: `astro-bugil`)을 입력함.
   - PowerShell이 "스크립트를 실행할 수 없습니다"라고 하면 `npm.cmd`, `npx.cmd`로 바꿔 입력함.
5. 마지막에 나오는 `https://astro-ai-api.○○○.workers.dev` 주소를 복사함.
6. 그 주소 뒤에 `/health`를 붙여 브라우저로 열었을 때 `{"status":"ok",...}`가 보이면 성공. (처음에는 몇 분 걸릴 수 있음)

## 2. 화면에 주소 넣기

`programs/astro-ai/index.html`에서 `const API_BASE`를 찾아 주소를 바꾸고 GitHub에 올림. 끝에 `/`는 붙이지 않음.

```js
const API_BASE = "https://astro-ai-api.○○○.workers.dev";
```

## 3. Firestore 규칙 추가

Firebase 콘솔 › `astro-bugil-web` › Firestore Database › 규칙.
이미 `astro_ai_` 항목이 있으면 건너뜀. 없으면 **기존 규칙은 그대로 두고** `match /databases/{database}/documents {` 바로 아래에 붙여넣고 **게시**함.

```
function aiSignedIn() { return request.auth != null && request.auth.token.email_verified == true; }
function aiEmail() { return request.auth.token.email.lower(); }
function aiOwner() { return aiSignedIn() && aiEmail() in get(/databases/$(database)/documents/config/owners).data.emails; }
function aiAdmin() { return aiSignedIn() && (exists(/databases/$(database)/documents/admins/$(aiEmail())) || aiOwner()); }
function aiUser() { return get(/databases/$(database)/documents/users/$(request.auth.uid)).data; }
function aiMember() { return aiSignedIn() && (aiAdmin() || (aiUser().get('member', false) == true && aiUser().get('banned', false) != true)); }

match /users/{uid}/astro_ai_conversations/{id} {
  allow read, write: if aiSignedIn() && request.auth.uid == uid && aiMember();
}
match /astro_ai_knowledge/{id} {
  allow read: if aiMember();
  allow write: if aiAdmin();
}
match /astro_ai_admin/research_policy {
  allow read: if aiMember();
  allow write: if aiOwner();
}
```

## 4. 사이트에 등록 · 확인

1. 사이트 › **프로그램 › 프로그램 등록** → 주소 `programs/astro-ai/index.html`
2. Astro AI를 열어 오른쪽 상태가 **연결됨**인지 보고, "안녕"을 보내 답이 오는지 확인함.
3. 운영담당자: **연구 정책 설정**에서 추론 깊이를 **표준**으로 낮추고(무료 사용량 절약), **사이트 · 부서 아카이브 동기화**를 한 번 실행함.

## 채팅 기능

- **실시간 출력 · 중지**: 답변이 나오는 대로 보이고, 전송 버튼이 **■ 중지**로 바뀜. 중지해도 이미 쓴 무료 사용량은 돌아오지 않음.
- **마크다운 · 수식 · 코드**: 표, LaTeX 수식, 코드 복사 지원.
- **▶ 실행**: Python 코드 블록을 브라우저에서 실행하고 그래프를 보여 줌. **코드를 읽어 보고 실행할 것** (첨부 자료나 검색 결과에 섞인 지시로 이상한 코드가 나올 수 있음).
- **🚀 로켓 설계**: 로켓 3D에 올라온 설계(또는 설계 패키지 ZIP)를 첨부해 분석함. 비행 CSV · 추력 곡선은 Python에서 `/astro_input/`으로 읽음. 무게중심 · 압력중심 자료가 없으면 안정성은 계산하지 않음.

## 5. 선택: 웹 검색 · 예비 모델

없어도 채팅은 동작함. 웹 검색을 쓰려면 Tavily 키가 필요함.

```
npx wrangler secret put TAVILY_API_KEY
npx wrangler secret put GOOGLE_AI_API_KEY
npx wrangler secret put OPENROUTER_API_KEY
```

키는 위 명령으로만 등록하고 파일이나 GitHub에 적지 않음.

## 무료 사용량

- Workers AI 무료분은 **계정 전체에서 하루 10,000 Neurons**이고 한국 시간 **오전 9시**에 초기화됨.
- 기본 모델(`qwen3.8-27b`)은 긴 답변 한 번에 대략 1,000 Neurons 이상 쓸 수 있어, 동아리 전체가 하루 수 회~수십 회 수준임. 연구 모드는 모델을 여러 번 불러 더 많이 씀.

## 문제 해결

| 증상 | 확인 |
|---|---|
| 주소 설정 필요 | 2단계의 `API_BASE` |
| 연결 실패 | `/health` 주소가 열리는지, 사이트 주소가 `wrangler.toml`의 `SITE_ORIGINS`에 있는지 |
| 로그인 인증 만료 오류가 계속 남 | Google Cloud 콘솔에서 Firebase API 키에 웹사이트(리퍼러) 제한이 걸려 있으면 Worker 호출이 막힘 |
| 대화 저장 실패 | 3단계 규칙 |
| 답변 실패 | `backend\astro-ai`에서 `npx wrangler tail`을 켜 두고 다시 보내 `chat failed:` 줄을 확인 |

코드를 고친 뒤에는 `npx wrangler deploy`를 다시 실행해야 반영됨.
