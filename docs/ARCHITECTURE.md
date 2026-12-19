# 현재 아키텍처와 데이터 계약

2026-12-20, 저장소 소스와 migration 기준입니다. 원격 DB 전체 스키마를 이번 문서 작업에서 재감사한 결과는 아닙니다.

## 책임 분리

| 계층 | 책임 | 코드 |
| --- | --- | --- |
| 화면 | 입력, 로딩·빈·오류 상태, 이동 | `src/app/` |
| 공통 UI | 디자인과 반복 상호작용 | `src/components/`, `src/theme/` |
| 데이터 접근 | 기능별 Supabase 호출과 응답 가공 | `src/lib/` |
| DB | 가족 권한, 공개 조건, 시험 상태·채점, 데이터 관계 | `supabase/migrations/` |
| 서버 함수 | 외부 AI, 인증 연동, 계정 삭제 | `supabase/functions/` |

## 핵심 데이터 관계

아래는 주요 연결만 표시한 개념도입니다. 전체 컬럼·외래 키·삭제 규칙은 migration을 기준으로 합니다.

```mermaid
erDiagram
    families ||--o{ family_members : members
    families ||--o{ family_invites : invitations
    families ||--o{ daily_questions : questions
    question_bank ||--o{ daily_questions : assigned
    daily_questions ||--o{ answers : responses
    answers ||--o{ answer_media : attachments
    answers ||--o{ answer_reactions : reactions
    answers ||--o{ answer_comments : comments
    families ||--o{ exam_challenges : challenges
    exam_challenges ||--o{ exam_rounds : rounds
    exam_challenges ||--o{ exam_submissions : submissions
```

| 데이터 | 저장 위치·읽기 시점 |
| --- | --- |
| 프로필·역할·상대 애칭 | `profiles`, `family_members`; 로그인·가족 상태 조회 때 읽음 |
| 질문·답변·첨부 | `daily_questions`, `answers`, `answer_media`; 홈·문답·추억에서 권한에 따라 조회 |
| 이미지 원본 | 비공개 `answer-media` Storage; 접근 가능한 경로에 서명 URL 발급 |
| AI 결과 | `memory_ai_summaries`, `family_ai_results`; 서버 검증 후 생성·재사용. 힌트는 DB 미저장 |
| 시험·칭호 | `exam_challenges`, `exam_rounds`, `exam_submissions`, `exam_titles`, `exam_title_preferences` |
| 활동 알림 | `notifications`; 수신자별 조회·읽음 처리 |
| 웹 알림 시각 | 브라우저 로컬 저장. 서버 푸시 일정과 다름 |

## 주요 API 경계

- 가족: `get_my_family`, `create_family_and_invite`, `preview_family_invite`, `accept_family_invite`.
- 시험: `exam_state`, `exam_create_challenge`, `exam_change_challenge`, `exam_submit`, `exam_my_titles`, `exam_select_title`.
- 연결 해제·복원: `disconnect_my_family`, `get_archived_family`, `request_family_reconnect`, `accept_family_reconnect`.
- AI: `memory-summary` Edge Function. 사용자와 대상 자료 권한을 검사하고 외부 공급자를 호출.
- 탈퇴: `delete-account` Edge Function. 토큰의 사용자 확인 → 파일 목록 확인·삭제 → `purge_account_data` → Auth 사용자 삭제.

삭제는 Storage·DB·Auth를 아우르는 단일 트랜잭션이 아닙니다. 각 단계 실패를 반환하며, 중간 실패 후 재시도와 정합성 점검을 후속 통합 테스트에서 확장해야 합니다.

## 백엔드 구성

1. Supabase 프로젝트와 Kakao 앱, Cloudflare Workers AI 계정을 준비합니다.
2. 새 DB에는 `supabase/migrations/`의 19개 파일을 이름순으로 적용합니다. 첫 파일은 `202612170001_profiles.sql`, 마지막은 `202612200004_family_reconnect.sql`입니다.
3. Kakao 로그인 공급자·Redirect URI·공유 도메인을 해당 환경에 맞게 등록합니다.
4. 사용하는 Edge Function을 배포합니다. AI 설정은 [AI_SETUP.md](AI_SETUP.md), 삭제 서버 설정은 [ACCOUNT_LIFECYCLE.md](ACCOUNT_LIFECYCLE.md)를 따릅니다.
5. 앱의 `.env.example`을 복사해 공개 클라이언트 설정만 입력합니다. 서버 비밀값은 서버 secrets에 저장합니다.
6. 별도 부모·자녀 테스트 계정으로 초대·답변 잠금·이미지·시험·연결 해제·재연결을 확인합니다. 실제 가족 기록으로 삭제 테스트를 하지 않습니다.

환경변수만 채워서는 테이블·RLS·외부 서비스 설정이 자동 생성되지 않습니다. 운영 DB에 전체 SQL을 재실행하는 방식으로 업데이트하지 않습니다.

## 현재 제품과 초기 설계의 차이

- 초기 Notion 문서의 SQLite 데모 구조·미연동 API 표는 현재 구현 상태를 나타내지 않습니다.
- 현재 데이터 접근은 `src/lib/`와 Supabase migration을 기준으로 합니다.
- 초기 시안의 티켓 소모 대신 문답 5개 완료 후 계속 도전할 수 있습니다.
- 웹 알림 설정 저장과 정시 OS 알림은 다른 기능입니다. 웹 정시 푸시는 제공하지 않습니다.
- 현재는 기록을 모두 수집해 검색합니다. 가상화와 배치 요청은 적용했지만 서버 검색·첫 페이지 우선 조회는 후속 개선 대상입니다.
