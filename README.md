# 마음온도

부모와 자녀가 매일 같은 질문에 답하고 추억을 쌓는 앱입니다.

## 시작하기

Grok Build(Cursor)에서 이 폴더를 엽니다. Expo SDK 58, Expo Router, TypeScript를 사용합니다.

1. 새로 받은 환경에서는 `npm ci`로 의존성을 설치합니다.
2. `npm start`로 Expo Go용 개발 서버를 실행합니다. 웹에서 확인하려면 `npm run web`을 실행합니다. iPhone 전용 개발 앱을 설치한 뒤에는 `npm run start:dev`를 사용합니다.

폰의 Expo Go에 개발 서버가 보이지 않으면 Mac과 폰을 같은 Wi-Fi에 연결하고 `npm start -- --lan --port 8081`로 실행합니다. Expo Go에서 터미널의 QR을 다시 스캔하거나 `exp://<Mac의 Wi-Fi 주소>:8081`을 입력합니다. `--localhost`로 시작한 서버는 폰에서 찾을 수 없습니다.

무료로 카카오 로그인을 계속 사용하려면 iPhone Safari에서 [공개 마음온도 웹 앱](https://maeumondo-family-invite.smartoffer256.chatgpt.site)을 엽니다. Safari 공유 메뉴에서 홈 화면에 추가할 수 있습니다. iOS가 ‘웹 앱으로 열기’를 제안하면 끄고 Safari 바로가기로 추가해야 Safari 로그인 기록을 계속 사용할 수 있습니다. 웹 배포는 `npm run export:web`으로 홈 화면 아이콘을 포함해 만듭니다.
3. `npm run typecheck`로 타입을 검사합니다.

시작 화면에서 카카오 로그인을 검증할 수 있습니다. 처음 로그인하면 역할·애칭 설정으로, 가족 연결을 완료한 뒤 다시 열면 홈 화면으로 이동합니다. Expo Go에서는 카카오 버튼이 공개 웹 앱을 열어 로그인합니다. iPhone 앱 안으로 인증 결과가 돌아오려면 전용 개발 앱이 필요합니다. 현재 Apple 개발자 서명 설정이 없어 iPhone 개발 빌드의 로그인 복귀는 아직 검증하지 않았습니다.

로그인 오류와 폰 검증 상태는 [트러블슈팅](TROUBLESHOOTING.md)에 기록합니다.
전체 DB 관계와 접근 정책의 검토 초안은 [DB·ERD 검토](docs/DB_ERD_REVIEW.md)에 기록했습니다. 실제 DB 변경은 기능 단계마다 진행합니다.
4단계 초대 함수와 화면 흐름은 [가족 초대 API·DB 계약](docs/FAMILY_INVITES.md)에 기록했습니다. 홈 화면은 피그마에 맞춰 구성하고 실제 가족 애칭을 표시합니다. 질문·답변·연속 문답·활동 기록은 아직 DB와 연결되지 않아 첫 질문 미리보기와 빈 활동 상태로 표시합니다.

## 색상

[팔레트](https://www.figma.com/design/eDTD6LUKsaWrM13cK9uV5T/?node-id=200-2136)의 20색과 시작 문구 전용 색을 `src/theme/colors.ts`에서 관리합니다. 화면에서는 `@/theme/colors`의 `colors.primary`처럼 용도별로 사용합니다. 기본색 변경 시 app.json의 시작 배경도 맞춥니다.

## 작업 기준

- [Notion 기획 및 개발 문서](https://app.notion.com/p/439c6e603765814299b4cc30ac4d3acf)
- [Figma 출시 화면](https://www.figma.com/design/eDTD6LUKsaWrM13cK9uV5T/?node-id=16-1403)
- [코딩 순서](https://app.notion.com/p/439c6e603765814d9071dcc0bc4b532f)
- [API 명세서](https://app.notion.com/p/439c6e60376581f99524fd21ad0033a6)

## 1단계 카카오 로그인 검증

1. `supabase/migrations`의 프로필 SQL을 적용합니다. 현재 Supabase 프로젝트에는 적용했습니다.
2. 카카오 로그인과 OpenID Connect를 켜고 REST API 키의 리디렉션 URI에 `https://프로젝트주소/functions/v1/kakao-oidc`를 등록합니다. 닉네임과 프로필 사진 동의항목은 사용하지 않습니다.
3. `supabase/functions/kakao-oidc`를 배포하고 공개 카카오 콜백을 받도록 함수의 JWT 검증을 끕니다. 함수 비밀값 `KAKAO_REST_API_KEY`, `KAKAO_CLIENT_SECRET`을 Supabase에 저장합니다. 비밀키는 앱에 넣지 않습니다.
4. `.env.local`에 Supabase 프로젝트 URL, `sb_publishable_` 공개 키, 카카오 REST API 공개 키를 입력하고 개발 서버를 재시작합니다.
5. 웹은 `http://localhost:8081/`에서 검증합니다. iPhone 로그인은 `maeumondo://auth/callback`을 받을 수 있는 개발 빌드가 필요합니다. Expo Go는 화면 확인에만 사용합니다.
