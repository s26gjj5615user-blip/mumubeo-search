# 무무버

가볍고 편안하게 웹을 탐색하는 검색 페이지입니다. 검색어는 Google 검색 결과로 연결되며, Firebase Authentication(이메일/비밀번호, Google, 전화번호)과 사용자별 Firestore 검색 기록을 지원합니다.

## 시작하기

```bash
npm install
cp .env.example .env.local
npm run dev
```

`.env.local`에 Firebase 웹 앱 설정값을 입력하세요. Firebase Console > Authentication > Sign-in method에서 이메일/비밀번호, Google, 전화번호, GitHub 제공업체를 활성화하고 앱을 실행할 도메인도 승인된 도메인에 추가해야 합니다. GitHub는 OAuth App을 생성하고 Firebase의 OAuth 리디렉션 URI(`https://<auth-domain>/__/auth/handler`)를 GitHub의 Authorization callback URL로 지정한 뒤, Client ID와 Client secret을 Firebase에 등록해야 합니다.

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Firebase 설정이 없더라도 검색은 사용할 수 있습니다. 로그인 기능은 Firebase 설정을 입력한 뒤 사용할 수 있습니다.

## Firebase 배포

프로젝트 설정은 `choimisakflow`로 지정되어 있습니다. Firebase CLI에 프로젝트 권한이 있는 계정으로 로그인한 뒤, Firebase Console에서 Firestore 데이터베이스를 생성하고 Authentication에서 이메일/비밀번호, Google, 전화번호 제공업체를 활성화하세요. `.env.local`에 등록된 웹 앱 설정값을 채우고 `npm run deploy`를 실행하면 Hosting과 Firestore 보안 규칙이 배포됩니다. 전화번호 인증에는 Firebase Console의 전화번호 인증 설정과 승인된 도메인이 필요합니다.

## 명령어

- `npm run dev` — 개발 서버
- `npm run build` — 타입 검사 및 프로덕션 빌드
- `npm run preview` — 프로덕션 빌드 미리보기
