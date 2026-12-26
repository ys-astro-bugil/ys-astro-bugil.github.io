# Astro AI 추가 배포 안내

## 이번 ZIP에 포함된 것
- `programs/astro-ai/index.html`: ASTRO 프로그램에 등록할 독립형 Astro AI 화면
- `backend/astro-ai/`: OpenAI 호환 언어 모델 서버에 연결하는 FastAPI 게이트웨이 기본 코드

## 1. GitHub Pages에 올리기
1. 기존 저장소를 백업합니다.
2. ZIP의 파일을 기존 저장소 루트에 덮어씁니다. 기존 파일은 삭제하지 않습니다.
3. GitHub에 push합니다.
4. 사이트의 프로그램 → 프로그램 등록에서 다음 주소로 등록합니다.
   - 주소: `programs/astro-ai/index.html`
   - 이름: `Astro AI`
   - 설명: `ASTRO 연구동아리 생성형 AI 작업공간`
   - 아이콘: `✦` 또는 원하는 아이콘
   - 사이트 안에서 열기: 켬

## 2. AI 백엔드 배포
GitHub Pages는 정적 호스팅이므로 Python API나 GPU 모델을 실행하지 않습니다. `backend/astro-ai/`를 별도의 Python 호스팅에 배포해야 합니다.

1. Python 3.11 이상 환경을 준비합니다.
2. `requirements.txt`를 설치합니다.
3. `.env.example`을 참고해 배포 환경변수를 설정합니다.
4. `ASTRO_ACCESS_TOKEN`을 충분히 긴 임의 문자열로 설정합니다.
5. `MODEL_BASE_URL`을 실제 OpenAI 호환 추론 서버 주소로 설정합니다.
6. `uvicorn main:app --host 0.0.0.0 --port $PORT`로 실행합니다. 플랫폼에 따라 포트 설정 문법은 조정합니다.
7. Astro AI 화면 오른쪽의 백엔드 주소와 접속 코드에 설정값을 입력합니다.

## 3. 현재 구현 범위와 미구현 범위
현재 ZIP은 Astro AI 화면과 텍스트 채팅용 API 게이트웨이 골격을 추가합니다. GPU 임대/연결, 실제 모델 호스팅, 이미지 생성, 이미지 편집, 서버측 파일 생성, 코드 실행, Firebase 로그인 토큰 검증, Firestore/Supabase 대화 저장은 아직 연결되지 않았습니다. 해당 기능들이 이미 작동한다고 간주하면 안 됩니다.

## 4. 다음 개발 순서
1. 실제 추론 서버를 선택하고 `MODEL_BASE_URL` 연결
2. Firebase ID 토큰 검증을 백엔드에 추가
3. 사용자별 대화 기록을 Firestore 또는 Supabase에 저장
4. 이미지 생성 모델과 API 연결
5. 격리 컨테이너 기반 파일 작업 및 코드 실행 기능 추가
6. 2~3명 동시 접속, 사용량 제한, 장애 복구 테스트

## 5. 보안
- 실제 API 키, Firebase 서비스 계정 키, Supabase `service_role` 키를 ZIP 또는 GitHub에 올리지 않습니다.
- 공개 사이트에 공통 접속 코드를 영구 삽입하지 않습니다. 현재 UI의 세션 입력은 초기 시제품 편의 기능일 뿐, 실제 사용자 인증을 대체하지 않습니다.
- AI 생성 코드 실행은 별도 격리 환경에서만 수행합니다.
