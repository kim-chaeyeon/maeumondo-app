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


## 2027-01-01 비기능 감사 추가 기록
기존 본문은 당시 기록으로 보존한다. 이번 범위·개선 후보는 [PRD](PRD.md), 역할별 근거·승인 상태는 [REVIEW_LOG](REVIEW_LOG.md), 이번 검사 결과는 [TEST_REPORT](TEST_REPORT.md)를 따른다. 기능·DB·디자인 구현 변경은 없다.

### 정적 감사 핵심 근거 — 2027-01-01
아래는 설계자·개발자 전달 근거다. 코드 존재와 실제 원격 동작은 별개이며 모든 변경은 후보다.

| 항목 | 파일:행·관찰 | 상태·후속 |
| --- | --- | --- |
| 권한 | src/lib/auth.ts:18-30 공개키/SecureStore, memory-summary/index.ts:16-53 인증·입력·권한 조회, daily_questions SQL:124-170 RLS/비공개 저장소 | 코드 확인, 원격 정책/교차가족 실행 미확인 |
| 기기 초안 | questions.ts:28-46 사용자/질문별 저장; delete-account.tsx:26-27·logout.tsx:19-21 세션/초대 정리, answer.tsx:113 제출 후 초안 삭제 | 탈퇴 초안 정리 호출 미발견, 실제 잔존 미실행. 로그아웃 정책 결정 |
| 탈퇴 복구 | functions/delete-account/index.ts:20-47 Storage→DB→Auth; account_lifecycle SQL:79-120 DB 정리 | 영속 작업상태·동시쓰기 조정 미발견. 단계 실패 손실은 추론, 기존 503 해결과 구분 |
| 개인정보 | my/privacy.tsx:8-13 처리 개요·본문 외부 전송 안내 | 실제 국가/계약·연령·이전 근거/기간 미확인. 부모 역할은 나이 검증 아님 |
| AI 사용량 | memory-summary/index.ts:63-88 캐시→외부호출→저장, 모든429 동일분류; ai.ts:7-27 클라이언트 요청 합침 | 서버 사용자별 제한/동시 생성 조정 미발견. 실제 플랜·제한 응답 미확인 |
| 사진 보상 | questions.ts:73-79 업로드 뒤 metadata 저장·실패 remove, remove 오류 미검사 | 고아/중복 파일 가능성 추론, 실제 파일 미확인 |
| 복구·운영 | ACCOUNT_LIFECYCLE 적용순서 백업 지시; 핵심 함수 오류코드 반환 | 실제 DB+파일 격리 복원·외부 경보 미확인. 원문/토큰/서명URL 제외한 운영 근거 필요 |
| 전체 조회 | memories.ts:16-49 전체 질문 수집·50개 단위 연계 조회 | 기존 후속 과제 재사용. 저장량/전송량 실측 없음 |

### 비용·백업 공식 확인
설계자 확인일 2027-01-01. 현재 계정 플랜·잔여량·호스팅 비용·SLA는 미확인이며 아래는 기술 확정/유료 전환 승인이 아니다.

| 후보·공식 출처 | 지속 무료 범위·초과/한계 | 선택 판단·대안 |
| --- | --- | --- |
| [Supabase Free](https://supabase.com/pricing) | 월$0, 활성2프로젝트·DB500MB·파일1GB·egress5GB+cached5GB·MAU5만, 비활성1주 pause | 현행 유지 후보. 사용량 감시·별도 보호된 백업 필요 |
| [Supabase 백업](https://supabase.com/docs/guides/platform/backups) | Free 자체 export/offsite 권고, DB 백업에 Storage 실제 파일 제외 | DB·파일 함께 복원 설계. Pro 월$25부터는 유료 확인 필요, 파일 보호 별도 |
| [Workers AI 가격](https://developers.cloudflare.com/workers-ai/platform/pricing/) | 매일1만 Neurons, UTC00시 초기화; Free 초과 실패, Paid 초과 $0.011/1000 | 현행+사용량 제어 후보. 무료 체험이 아닌 반복 할당; 실제 Free 여부 미확인 |
| [AI 제한](https://developers.cloudflare.com/workers-ai/platform/limits/)·[데이터 처리](https://developers.cloudflare.com/workers-ai/platform/data-usage/) | 기본 text generation 300요청/분은 일일량과 별개. 일반 비상태 추론 종료 후 입출력 미보존·학습 미사용, 상태기능/로그/법률 예외 별도 | 모든429를 다음날 해결로 단정하지 않음. 모든 정보 무저장 주장 금지 |

가격/제한/데이터 문서 갱신 표시는 각각 2026-12-23/12-11/10-16, 백업 12-30. Supabase 가격 갱신일 미확인. RLS 공식 참고: https://supabase.com/docs/guides/database/postgres/row-level-security .
