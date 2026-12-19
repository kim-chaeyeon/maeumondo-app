# 마음온도

부모와 자녀가 같은 질문에 답하고 추억을 쌓는 Expo 앱입니다. Expo SDK 58, Expo Router, TypeScript, Supabase를 사용합니다.

## 실행

1. `npm ci`로 의존성을 설치합니다.
2. `.env.local`에 `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `EXPO_PUBLIC_KAKAO_REST_API_KEY`, `EXPO_PUBLIC_KAKAO_JS_KEY`를 설정합니다. 실제 키 값과 비밀키는 Git에 넣지 않습니다.
3. `npm start`로 Expo Go 개발 서버를, `npm run web`으로 웹 개발 서버를 실행합니다. 타입 검사 `npm run typecheck`, AI 서버 분기 검사 `node scripts/test-ai-server.mjs`, 웹 빌드 검사 `npm run export:web`을 사용할 수 있습니다. 마지막 명령은 `dist/`를 만들며 공개 배포는 하지 않습니다.

폰에서 개발 서버가 보이지 않으면 Mac과 폰을 같은 Wi-Fi에 연결하고 `npm start -- --lan --port 8081`로 시작한 뒤 QR을 다시 스캔합니다. `--localhost` 주소는 폰에서 접속할 수 없습니다. Expo Go의 카카오 버튼은 공개 웹 앱을 엽니다. iPhone에서 무료로 카카오 로그인을 사용하려면 Safari에서 [마음온도 웹 앱](https://maeumondo-family-invite.smartoffer256.chatgpt.site)을 열어 사용합니다. 웹 앱 배포는 별도 작업입니다. iOS 앱 안으로 카카오 인증 결과를 돌려받는 개발 빌드는 Apple 서명이 필요하며 아직 실기기에서 확인하지 않았습니다.

## 기능과 데이터

카카오 로그인 뒤 역할·애칭을 설정하고 가족 초대를 수락합니다. 연결된 사용자는 다시 접속하면 홈으로 이동합니다. 오늘의 질문은 `question_bank`에서 가족별로 배정하며, 답변한 질문은 다시 배정하지 않습니다. 두 사람의 답변이 모두 등록되면 서로의 답변, 사진, 반응, 댓글, 추억 보관함에서 볼 수 있습니다. 콕 찌르기와 활동 알림, 가족 능력고사, 설정 화면도 연결되어 있습니다. 마이페이지의 로그아웃과 회원 탈퇴는 별도 화면으로 열리고, 가족 연결 관리에서 연결을 해제할 수 있습니다. 연결을 해제한 두 사용자 모두 홈과 기존 추억 보관함을 이용할 수 있습니다. 카카오톡 재연결 요청을 받은 기존 가족이 수락하면 역할·애칭과 기존 가족 연결을 복원합니다.

사진은 비공개 Supabase Storage에 보관하며, 파일 정보는 DB에 저장합니다. 가족 능력고사의 문항·제출·점수는 DB 함수에서 관리합니다. 질문 목록을 보존한 채 계정·답변 데이터를 초기화하는 절차는 일반 실행 과정이 아니므로 여기서 자동화하지 않습니다.

## DB와 서버 적용

`supabase/migrations/`의 SQL을 파일명 순서로 적용합니다. `202612170001_profiles.sql`부터 `202612200004_family_reconnect.sql`까지 포함합니다. 이미 운영 DB에 적용한 파일을 다시 실행하기 전에는 기존 객체와 데이터 상태를 확인합니다. 새 계정 관리 기능은 마지막 migration과 `delete-account` Edge Function 배포가 모두 필요합니다. 주요 구조는 다음과 같습니다.

| 영역 | DB 구조 | 접근 방식 |
| --- | --- | --- |
| 로그인·가족 | `profiles`, `families`, `family_members`, `family_invites` | 사용자·가족 검증과 초대 RPC |
| 문답·추억 | `question_bank`, `daily_questions`, `answers`, `answer_media`, `answer_reactions`, `answer_comments` | 가족별 질문, 양쪽 답변 후 공개 |
| 알림·응원 | `notifications`, 콕 찌르기 RPC | 수신자와 가족 검증 |
| 가족 능력고사 | `exam_challenges`, `exam_rounds`, `exam_submissions`, `exam_titles`, `exam_title_preferences` | 참가자 검증, DB 채점 |
| AI | `memory_ai_summaries`, `family_ai_results` | 서버 함수만 생성·저장, 가족 권한 확인 |

`supabase/functions/`에는 카카오 로그인 함수와 AI 함수가 있습니다. AI는 Cloudflare Workers AI를 서버에서 호출합니다. 답변 힌트는 질문·작성 중인 글·말투, 다정한 통역과 추억 요약은 질문·두 답변, 시험 총평은 완료된 문항·정오답을 사용합니다. 이름과 사진은 별도 항목으로 보내지 않습니다. 자세한 설정·권한·검증 범위는 [AI 연결 문서](docs/AI_SETUP.md)를 참고합니다. 서버 비밀값은 Supabase Edge Function secrets에만 저장합니다.

## 개발 자료

- [칭호·알림 API와 DB 계약](docs/EXAM_TITLES_AND_NOTIFICATIONS.md)
- [최근 배포·검증 결과와 남은 작업](docs/RELEASE_2026_12_19.md)
- [가족 초대 API·DB 계약](docs/FAMILY_INVITES.md)
- [초기 DB·ERD 검토안](docs/DB_ERD_REVIEW.md): 초기 설계 기록이며 현재 DB 현황은 위 표와 migration을 기준으로 합니다.
- [트러블슈팅과 검증 기록](TROUBLESHOOTING.md)
- [Notion 기획 문서](https://app.notion.com/p/439c6e603765814299b4cc30ac4d3acf)
- [Notion 코딩 순서](https://app.notion.com/p/439c6e603765814d9071dcc0bc4b532f)
- [Notion API 명세서](https://app.notion.com/p/439c6e60376581f99524fd21ad0033a6)
- [Figma 화면](https://www.figma.com/design/eDTD6LUKsaWrM13cK9uV5T/?node-id=16-1403)

색상은 `src/theme/colors.ts`, 화면별 공통 UI는 `src/components/`에서 관리합니다.

## 최근 설정·시험 수정

- 가족 문답을 5개 이상 완료하면 시험 도전 자격을 유지합니다. 티켓을 소모하지 않습니다.
- 시험 탭은 진행 중인 시험 또는 최근 완료 결과를 우선 표시합니다.
- 마이페이지에는 알림 설정과 획득 칭호 개수를 표시하며, 카드 마지막 항목에는 구분선을 넣지 않습니다.
- 웹 알림 설정은 해당 브라우저에 저장됩니다. 웹 정시 알림은 지원하지 않습니다. 대표 칭호는 서버에 저장해 같은 계정·가족의 기기 간에 동기화합니다.
- [설정 화면 검증 기록](docs/SETTINGS_DESIGN_FIX.md)을 참고하세요. 칭호는 점수 구간별 4종씩 총 12종이며, 새 시험 완료 시 같은 구간의 미획득 칭호부터 지급합니다.

- 홈 알림 배지는 읽지 않은 알림이 있으면 표시됩니다. 홈에 있는 동안 15초마다 확인하며 알림함을 열면 조회된 알림을 읽음 처리합니다. 이는 OS 푸시 알림과 별개입니다.

### 검색·로딩 최적화

추억 자동 검색(300ms), 목록 가상화, 첫 로딩 스켈레톤, 재조회 실패 시 기존 목록 보존, 사진 URL 일괄 요청을 적용했습니다. [적용 범위·검증·남은 측정](docs/UX_OPTIMIZATION.md)을 참고하세요.

로딩 화면은 홈·질문·답변·마이·칭호·알림·추억·시험과 AI 결과 영역별로 구성되며 은은한 물결 효과를 제공합니다. 기기의 동작 줄이기 설정을 존중합니다. 개발 중에는 `/dev/loading-preview`에서 모든 형태를 확인할 수 있습니다(배포 환경에서는 홈 이동). 상세 조회 최적화 및 화면별 검증 범위는 [UX 최적화 기록](docs/UX_OPTIMIZATION.md)에 정리했습니다.


최적화·사용자 경험 작업의 전체 변경 목록, 관련 파일, Git 커밋, 배포 결과, 검증 방법과 남은 작업은 [최적화·사용자 경험 총정리](docs/UX_OPTIMIZATION.md)를 기준으로 확인하세요. 오류 원인과 해결은 [트러블슈팅](TROUBLESHOOTING.md), 반영 이력은 [배포 기록](docs/RELEASE_2026_12_19.md)에 연결되어 있습니다.


### 사진 로딩 UX 후속 개선

사진첩·첨부사진 창·썸네일·공유 미리보기에 사진별 물결 스켈레톤과 실패 재시도를 적용했습니다. 사진이 준비되기 전 공유 저장을 막고, 설정 초기값 덮어쓰기와 인증 오류 복귀도 보완했습니다. 총 16가지 스켈레톤 형태 및 모든 라우트의 확인 범위/미검증 조건은 [최적화·화면별 점검 기록](docs/UX_OPTIMIZATION.md#사진별-로딩과-전체-라우트-후속-점검)을 참고하세요. 새 DB 변경이나 데이터 삭제는 없습니다.
