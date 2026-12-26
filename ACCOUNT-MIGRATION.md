# ASTRO 계정 이전 메모

## 새 배포 대상
- GitHub 저장소: `ys-astro-bugil/ys-astro-bugil.github.io` (Public)
- GitHub Pages 기본 주소: `https://ys-astro-bugil.github.io/`
- 기존 사용자 도메인: `astro-bugil.kro.kr` (CNAME 유지; DNS가 기존 GitHub Pages를 가리키고 있어야 함)
- Firebase 프로젝트: `astro-bugil-web`
- Supabase 프로젝트: `https://pxxyckyltonpcmrzbrkk.supabase.co`

## GitHub Pages
저장소 루트에 `index.html`이 있으므로 별도 빌드 과정 없이 배포할 수 있습니다. GitHub 저장소 Settings → Pages에서 배포 소스를 `Deploy from a branch`, Branch `main`, Folder `/ (root)`로 설정하세요.

## Firebase Authentication
Authentication → Settings → Authorized domains에 다음 도메인을 등록하세요.
- `ys-astro-bugil.github.io`
- `astro-bugil.kro.kr` (기존 사용자 도메인을 유지할 경우)

## Supabase
Authentication → Third-party Auth에서 Firebase provider를 활성화하고 Project ID `astro-bugil-web`을 지정하세요. 아래의 별도 `astro-bugil-supabase-setup.sql`을 SQL Editor에서 실행한 뒤, Firebase ID Token이 Supabase Storage 요청에 전달되는지 확인하세요.

## 보안 파일
`astro-bugil-firestore.rules`와 `astro-bugil-supabase-setup.sql`은 별도 파일로 전달합니다. 둘 다 공개 저장소에 커밋하지 마세요. `.gitignore`에 제외 규칙을 넣었습니다. Firebase service-account JSON, Supabase Secret/service_role key, DB 비밀번호는 브라우저 코드나 GitHub에 넣지 마세요.

## 데이터 이전 주의
이 패키지는 새 프로젝트의 연결 설정만 변경합니다. 기존 Firebase Auth 사용자, Firestore 문서, Storage 파일은 자동 복사되지 않습니다. 새 프로젝트에서 실제 데이터가 필요하면 별도의 데이터 내보내기/가져오기를 진행해야 합니다.
