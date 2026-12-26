# ASTRO AI 웹 내장 엔진 버전 — 배포 안내

이 배포본은 일반 회원에게 Docker, 로컬 파일 서버, Tika 또는 LibreOffice 설치를 요구하지 않습니다. PDF.js, Mammoth, SheetJS, Papa Parse, JSZip, Tesseract.js, PptxGenJS, Three.js, SQL.js, Hyparquet, Dxf-Parser, ExifR 등 브라우저 라이브러리를 필요한 기능을 사용할 때 CDN에서 지연 로딩합니다. Python은 Pyodide WebAssembly Worker에서 실행합니다. AI 추론·권한검사·검색은 Cloudflare Worker가 담당합니다.

## A. GitHub Pages에 전체 웹사이트 업로드

1. ZIP을 다운로드하고 압축을 풉니다.
2. 압축 해제된 `ys-astro-bugil.github.io` 폴더에 들어갑니다.
3. 폴더 내부 파일과 하위 폴더를 모두 GitHub 저장소 `ys-astro-bugil/ys-astro-bugil.github.io` 최상위에 업로드합니다. 상위 폴더 자체를 다시 한 겹 중첩하지 않습니다.
4. GitHub에서 `Commit changes`를 누릅니다.
5. 저장소 Settings → Pages에서 배포 상태를 확인합니다.

## B. Firebase Firestore 규칙 전체 교체

1. [Firebase Console](https://console.firebase.google.com/)에서 프로젝트 `astro-bugil-web`을 선택합니다.
2. Firestore Database → Rules로 이동합니다.
3. 기존 규칙 전체를 로컬 텍스트 파일에 백업합니다.
4. 이 배포와 함께 제공된 별도 파일 `FIREBASE-FIRESTORE-RULES-COMPLETE.txt`를 엽니다.
5. 그 파일의 전체 내용을 복사해 Firebase Rules 편집기의 기존 내용을 전부 교체합니다.
6. `Publish`를 누릅니다.

이 파일은 현재 ASTRO 기본 규칙과 Astro AI 개인 대화, RAG 지식 인덱스, 운영담당자 전용 연구 정책 규칙을 합친 전체 버전입니다. 반드시 `astro-bugil-web` 프로젝트에만 적용하세요. 규칙 전체 교체 전 백업을 권장합니다.

## C. Supabase SQL 전체 실행

1. [Supabase Dashboard](https://supabase.com/dashboard/)에서 프로젝트 `pxxyckyltonpcmrzbrkk`를 엽니다.
2. 왼쪽 메뉴의 SQL Editor → `New query`를 선택합니다.
3. 별도 제공 파일 `SUPABASE-SETUP-COMPLETE.sql`의 전체 내용을 복사해 붙여넣습니다.
4. `Run`을 누릅니다. 별도 placeholder 수정 없이 실행할 수 있습니다.

이 SQL은 기존 ASTRO 사진 저장소 `astro-photos`, 로켓 3D 설계 저장소 `astro-models`, 운영담당자·관리자 목록과 Storage 정책을 설정합니다. Astro AI의 대화 기록, 회원 권한, 연구 정책은 Firebase Firestore에 저장하므로 AI 전용 Supabase 테이블은 만들지 않습니다.

추가로 Firebase 로그인을 Supabase Storage에서 검증하려면 Supabase Dashboard → Authentication → Third-Party Auth → Add integration → Firebase를 선택하고 Firebase Project ID에 `astro-bugil-web`을 등록해야 합니다. 이 제공자 연결은 SQL Editor에서 실행하는 SQL만으로 설정할 수 없는 대시보드 인증 설정입니다. Supabase의 Firebase 연동 문서에서 안내하는 `role: authenticated` custom claim도 Firebase 로그인 토큰에 포함되도록 설정해야 `authenticated` 대상 정책이 적용됩니다. <https://supabase.com/docs/guides/auth/third-party/firebase-auth>

새 Supabase 프로젝트에서 `astro_owners` 테이블이 비어 있다면 SQL 실행 뒤 파일 끝의 주석 예시 한 줄을 실제 Firebase 로그인 이메일로 바꾸고 주석을 해제해 한 번 실행해야 합니다. 이미 운영담당자가 등록되어 있다면 추가 작업은 필요 없습니다. 이 이메일 등록은 SQL을 그대로 실행하는 기본 단계와 별개인 최초 부트스트랩 단계입니다.

## D. Cloudflare Worker 배포

Astro AI의 채팅·모델 라우팅·권한 검사·아카이브 검색 API는 Cloudflare Worker가 담당합니다. 배포 이후에는 사용자 PC의 PowerShell이나 Node.js를 계속 켜둘 필요가 없습니다.

1. [Node.js LTS](https://nodejs.org/)를 설치합니다.
2. 압축 해제한 웹사이트 폴더에서 `backend/astro-ai` 폴더로 이동합니다.
3. 파일 탐색기 주소창에 `powershell`을 입력하고 Enter를 눌러 해당 폴더 위치에서 PowerShell을 엽니다.
4. 다음 명령을 한 줄씩 실행합니다.

```bash
npm install
npx wrangler login
npx wrangler deploy
```

5. 브라우저에서 Cloudflare 로그인을 완료하고 권한을 승인합니다.
6. 배포 완료 메시지의 `https://astro-ai-api.<계정하위도메인>.workers.dev` 주소를 복사합니다.
7. `programs/astro-ai/index.html`을 열고 `const API_BASE = ...`를 검색합니다. `YOUR_SUBDOMAIN` placeholder를 실제 Worker 주소로 교체합니다.
8. 수정한 `index.html`을 GitHub 저장소에 다시 업로드합니다.

이 단계에서 배포하는 것은 AI API Worker입니다. 일반 회원의 파일 엔진을 위한 별도 서버나 Docker 컨테이너는 배포하지 않습니다.

## E. 선택형 API 키 설정

기본 Workers AI 경로는 Cloudflare AI 바인딩을 사용합니다. 웹 검색 및 외부 모델 대체 경로를 활성화하려면 필요한 키를 발급한 뒤 Worker 폴더에서 설정합니다.

```bash
npx wrangler secret put TAVILY_API_KEY
npx wrangler secret put GOOGLE_AI_API_KEY
npx wrangler secret put OPENROUTER_API_KEY
```

각 명령이 입력을 요청하면 해당 서비스의 실제 API 키를 붙여넣습니다. 모든 키는 Cloudflare Secret으로 등록해야 하며, HTML·JavaScript·GitHub 저장소에 직접 기록하지 않습니다. 외부 검색·모델 무료 티어의 한도는 제공자별로 별도 적용됩니다.

## F. Astro AI 사용 및 권한 확인

1. ASTRO 웹사이트에 로그인합니다.
2. 프로그램 모음에서 Astro AI를 엽니다. 부원 이상 계정만 사용할 수 있으며 Worker가 Firebase 로그인 토큰과 회원 상태를 서버에서 다시 확인합니다.
3. 일반 부원 계정으로 채팅·문서 첨부·파일 생성을 시험합니다.
4. 운영담당자 계정으로 접속하면 `Astro AI 연구 정책 설정` 메뉴가 표시됩니다.
5. 운영담당자가 아닌 계정은 설정 저장 요청을 서버에서 403으로 거부합니다.
6. 운영담당자는 `사이트·부서 아카이브 동기화`를 실행해 내부 자료 검색 인덱스를 갱신합니다.

운영담당자 판별 기준은 Firebase Firestore의 `config/owners` 문서 안 `emails` 배열입니다. 관리자·지도교사·기장·부기장은 AI 사용 권한은 있을 수 있으나 연구 정책 설정을 수정할 수 없습니다.

## 브라우저 엔진 및 한계

실제 파일 지원 범위·버전·제한은 `ASTRO-AI-CAPABILITIES.md`에 정리되어 있습니다. 핵심 구성은 PDF.js, Mammoth, SheetJS, Papa Parse, JSZip, Tesseract.js, PptxGenJS, html2pdf.js, Three.js, Dxf-Parser, SQL.js, Hyparquet, ExifR, Pyodide입니다. 기능 실행 시 필요한 라이브러리만 CDN에서 내려받습니다.

모든 파일 확장자와 모든 버전·기능을 완벽히 처리하는 것은 아닙니다. 구형 DOC/PPT, 일부 DWG/독점 CAD, 대형 Parquet 전체 데이터, 일부 바이너리 과학 데이터, 브라우저가 디코딩할 수 없는 코덱, 전체 GPU 시뮬레이션은 제한됩니다. 이런 경우 브라우저 분석기가 확인 가능한 구조와 한계를 알려주고 지원 가능한 중립 형식으로 변환하는 방법을 안내해야 합니다.

파일 분석은 우선 브라우저에서 수행합니다. AI 전송을 누르면 추출 텍스트, 이미지 축소본, 오디오 전사 내용 등이 Cloudflare Worker와 설정된 모델 제공자에 전송될 수 있습니다. 원본 첨부 바이너리 전체는 Firestore 대화 문서에 저장하지 않지만, 대화 본문에 포함된 추출 텍스트는 개인 대화 기록으로 저장될 수 있습니다. 민감 자료를 올리기 전에 동아리 자료 공유 기준을 확인하세요.

## 무료 사용량

Astro 자체 토큰 잔액제는 없습니다. 하지만 Cloudflare Workers AI 일일 연산 할당량, Worker 요청 제한, 외부 모델·검색 서비스의 무료 호출 제한, CDN 가용성, 브라우저 CPU·RAM 및 파일 크기 제한은 남아 있습니다. 같은 Cloudflare 계정 내 모델을 바꾸어도 계정 전체 무료 할당량이 초기화되지는 않습니다. 따라서 영구 무제한 GPU 연산은 보장할 수 없습니다.
