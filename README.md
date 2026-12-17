# 마음온도

부모와 자녀가 매일 같은 질문에 답하고 추억을 쌓는 앱입니다.

## 시작하기

Grok Build(Cursor)에서 이 폴더를 엽니다. Expo SDK 58, Expo Router, TypeScript를 사용합니다.

1. 새로 받은 환경에서는 `npm ci`로 의존성을 설치합니다.
2. `npm start`로 개발 서버를 실행합니다. 웹에서 확인하려면 `npm run web`을 실행합니다.
3. `npm run typecheck`로 타입을 검사합니다.

시작 화면에 카카오 로그인 검증용 버튼을 추가했습니다. 서비스 설정과 실기기 검증은 아직 남아 있습니다.

## 색상

[팔레트](https://www.figma.com/design/eDTD6LUKsaWrM13cK9uV5T/?node-id=200-2136)의 20색과 시작 문구 전용 색을 `src/theme/colors.ts`에서 관리합니다. 화면에서는 `@/theme/colors`의 `colors.primary`처럼 용도별로 사용합니다. 기본색 변경 시 app.json의 시작 배경도 맞춥니다.

## 작업 기준

- [Notion 기획 및 개발 문서](https://app.notion.com/p/439c6e603765814299b4cc30ac4d3acf)
- [Figma 출시 화면](https://www.figma.com/design/eDTD6LUKsaWrM13cK9uV5T/?node-id=16-1403)
- [코딩 순서](https://app.notion.com/p/439c6e603765814d9071dcc0bc4b532f)
- [API 명세서](https://app.notion.com/p/439c6e60376581f99524fd21ad0033a6)

## 1단계 카카오 로그인 검증

1. 새 개발용 Supabase 프로젝트에 supabase/migrations의 프로필 SQL을 적용합니다. 기존 테이블이 있으면 먼저 스키마와 정책을 대조합니다.
2. 카카오 개발자 콘솔에서 로그인을 활성화하고 카카오 REST API 키의 Redirect URI에 Supabase 대시보드가 표시하는 https://프로젝트주소/auth/v1/callback 을 등록합니다.
3. Supabase Auth의 Kakao 제공자에 REST API 키와 필요한 Client Secret을 설정합니다. 이메일을 요청하지 않는 구성에서 이메일 없는 계정 허용 여부를 확인합니다. 비밀키는 앱에 넣지 않습니다.
4. Supabase Redirect URLs에 maeumondo://auth/callback 및 웹 검증 주소 http://localhost:8081/ 를 등록합니다.
5. .env.local에 프로젝트 URL과 sb_publishable_ 공개 키만 입력하고 서버를 재시작합니다.
6. 웹과 iPhone 개발 빌드에서 로그인 취소, 성공 후 복귀, 사용자 및 본인 프로필 생성, 재실행 후 유지, 로그아웃을 검증합니다. Expo Go는 화면 확인에만 사용합니다. 로그인 도중 앱이 종료되면 다시 시작합니다.
