# 마음온도

부모와 자녀가 매일 같은 질문에 답하고 추억을 쌓는 앱입니다.

## 시작하기

Grok Build(Cursor)에서 이 폴더를 엽니다. Expo SDK 58, Expo Router, TypeScript를 사용합니다.

1. 새로 받은 환경에서는 `npm ci`로 의존성을 설치합니다.
2. `npm start`로 개발 서버를 실행합니다. 웹에서 확인하려면 `npm run web`을 실행합니다.
3. `npm run typecheck`로 타입을 검사합니다.

시작 화면은 로고와 캐릭터, 소개 문구까지 구현했습니다. 로그인과 초대는 아직 연결하지 않았습니다.

## 색상

[팔레트](https://www.figma.com/design/eDTD6LUKsaWrM13cK9uV5T/?node-id=200-2136)의 20색과 시작 문구 전용 색을 `src/theme/colors.ts`에서 관리합니다. 화면에서는 `@/theme/colors`의 `colors.primary`처럼 용도별로 사용합니다. 기본색 변경 시 app.json의 시작 배경도 맞춥니다.

## 작업 기준

- [Notion 기획 및 개발 문서](https://app.notion.com/p/439c6e603765814299b4cc30ac4d3acf)
- [Figma 출시 화면](https://www.figma.com/design/eDTD6LUKsaWrM13cK9uV5T/?node-id=16-1403)
- [코딩 순서](https://app.notion.com/p/439c6e603765814d9071dcc0bc4b532f)
- [API 명세서](https://app.notion.com/p/439c6e60376581f99524fd21ad0033a6)

다음 개발 단계는 카카오 로그인 단독 검증입니다.
