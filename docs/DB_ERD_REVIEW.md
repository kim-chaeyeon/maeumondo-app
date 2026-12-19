# 3단계 DB·ERD 검토 초안

검토일: 2026-12-18. 이 문서는 당시의 설계 검토이며 실행 SQL이나 현재 DB 현황표가 아닙니다. 현재 구조는 `supabase/migrations/`와 [README](../README.md)를 확인합니다. 기능 구현 시점마다 별도 migration을 작성합니다.

## 기준과 현재 상태

- [코딩 순서](https://app.notion.com/p/439c6e603765814d9071dcc0bc4b532f)의 3단계 범위와 [API 명세서](https://app.notion.com/p/439c6e60376581f99524fd21ad0033a6)를 기준으로 검토했습니다.
- 3단계 검토 당시 DB에는 `profiles`만 있었습니다. 이후 4단계를 시작하면서 `families`, `family_members`, `family_invites`를 기능별 migration으로 추가했습니다. 다른 제안 테이블은 아직 생성하지 않았습니다.
- API 명세서의 구현 상태는 실제 프로젝트와 맞춰 갱신 중입니다. 질문·답변·시험 등은 여전히 설계 대상입니다.
- 인증 사용자는 `auth.users`에 있고, `public.profiles`는 `auth.users.id`를 참조합니다. 현재 프로필 테이블의 RLS는 본인 조회·생성만 허용합니다.
- 1단계는 웹 로그인과 프로필 생성까지 확인했습니다. 실제 폰의 로그인 복귀·재실행 세션·로그아웃 검증이 남아 있어 완료 상태가 아닙니다.

## 핵심 관계

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : has
  AUTH_USERS ||--o| FAMILY_MEMBERS : joins_active
  FAMILIES ||--o{ FAMILY_MEMBERS : contains
  FAMILIES ||--o{ FAMILY_INVITES : issues
  QUESTIONS ||--o{ DAILY_QUESTIONS : assigned_as
  FAMILIES ||--o{ DAILY_QUESTIONS : receives
  DAILY_QUESTIONS ||--o{ ANSWERS : has_two
  ANSWERS ||--o{ ANSWER_MEDIA : attaches
  ANSWERS ||--o{ ANSWER_REACTIONS : receives
  ANSWERS ||--o{ ANSWER_COMMENTS : receives
  FAMILIES ||--o{ POKES : sends
  AUTH_USERS ||--o{ NOTIFICATIONS : receives
  FAMILIES ||--o{ EXAM_TICKETS : earns
  EXAM_TICKETS ||--o| EXAM_CHALLENGES : used_by
  EXAM_CHALLENGES ||--o| EXAM_SESSIONS : starts
  EXAM_SESSIONS ||--o{ EXAM_ROUNDS : contains
  EXAM_ROUNDS ||--o{ EXAM_ITEMS : asks
  EXAM_ITEMS ||--o{ EXAM_ANSWERS : receives
  TITLES ||--o{ USER_TITLES : awarded_as
  AUTH_USERS ||--|| USER_SETTINGS : configures
```

`AUTH_USERS`는 Supabase `auth.users`입니다. 이 도표의 나머지 이름과 관계는 3단계 검토 당시 제안이며 실제 이름·구조와 다를 수 있습니다. 현재 구조는 migration 파일을 기준으로 확인합니다.

## 가족과 상호 애칭

| 테이블 | 핵심 필드 | 제약과 의미 |
| --- | --- | --- |
| `profiles` | `id`, `display_name`, 시각 | 로그인 사용자 정보. 카카오 닉네임·사진은 요구하지 않습니다. |
| `families` | `id`, `created_by`, `status`, `created_at`, `closed_at` | `status`는 연결 대기·연결·종료를 구분합니다. |
| `family_members` | `family_id`, `user_id`, `role`, `nickname_for_partner`, `joined_at`, `left_at` | `role`은 `parent` 또는 `child`. 한 가족에서 활성 역할당 한 명, 사용자당 활성 가족 하나로 제한합니다. |
| `family_invites` | `id`, `family_id`, `created_by`, `invitee_role`, `code_hash`, `expires_at`, `accepted_by`, `accepted_at` | 코드 원문은 저장하지 않습니다. 만료·1회 사용·중복 수락을 서버 트랜잭션으로 판정합니다. |

- `nickname_for_partner`는 **그 행의 사용자가 상대에게 지어 준 애칭**입니다. 자녀 행의 값은 자녀가 부모를 부르는 이름입니다. 상대방의 카카오 프로필 이름을 가져오지 않습니다.
- 가족 연결 전에는 초대한 사람이 입력한 애칭을 상대에게 공개하지 않습니다. 연결 후에는 두 사람이 각각 지은 애칭을 조회할 수 있습니다.
- 활성 멤버의 `(family_id, role)`과 `user_id`에 부분 유니크 인덱스를 둡니다(`left_at IS NULL`). 이로써 최대 두 명과 부모·자녀 한 명씩을 강제합니다. “정확히 두 명”은 두 번째 멤버가 들어올 때 서버 함수에서 `connected`로 바꾸며 확인합니다.
- 초대 수락 함수는 초대 행과 가족 행을 잠그고, 현재 사용자·역할·만료·미사용 상태를 확인한 뒤 멤버 추가와 `accepted_at` 기록을 한 트랜잭션으로 수행해야 합니다. 앱이 보낸 `user_id`나 `role`을 그대로 신뢰하지 않습니다.

## 매일 질문과 답변 공개

| 테이블 | 핵심 필드 | 제약과 의미 |
| --- | --- | --- |
| `questions` | `id`, `prompt`, `category`, `mood`, `active` | 질문 원본. 날짜를 가족별 배정 기록과 섞지 않습니다. |
| `daily_questions` | `id`, `family_id`, `question_id`, `local_date`, `assigned_at` | `(family_id, local_date)` 유니크. 가족 두 사람에게 같은 질문을 배정합니다. 날짜 경계는 서버에서 Asia/Seoul 기준으로 계산합니다. |
| `answers` | `id`, `daily_question_id`, `author_id`, `content`, `submitted_at`, `updated_at` | `(daily_question_id, author_id)` 유니크. 작성자는 해당 가족의 활성 멤버여야 합니다. |
| `answer_media` | `id`, `answer_id`, `kind`, `storage_path`, `mime_type`, `size_bytes`, `duration_ms` | 사진·음성 메타데이터. 파일은 비공개 Storage에 둡니다. |
| `answer_reactions` | `id`, `answer_id`, `actor_id`, `kind` | 답변 공개 후 가족 구성원만 반응합니다. 중복 규칙은 `(answer_id, actor_id, kind)` 유니크를 제안합니다. |
| `answer_comments` | `id`, `answer_id`, `author_id`, `content`, `created_at` | 답변 공개 후 한 줄 댓글. 작성자 본인만 수정·삭제합니다. |

- 답변 본문, 첨부 파일, 댓글, 반응은 **두 사람 모두 제출한 뒤** 상대에게 공개합니다. 제출 전에는 본인 답변만 읽을 수 있고 상대에게는 제출 여부와 시각만 제공합니다. 앱에서 가리는 것만으로는 부족합니다.
- 원본 `answers`와 `answer_media`의 일반 RLS 조회는 작성자 본인으로 제한하고, 서버 함수가 두 제출을 확인한 뒤 가족용 답변을 반환하는 구성을 제안합니다. Storage의 서명 URL도 같은 서버 판정 뒤 발급합니다. 미디어 경로만 알아도 직접 읽을 수 없게 합니다.
- 질문 상태는 두 사람의 제출 여부로 네 가지를 계산합니다. `none`, `partner_only`, `me_only`, `both`. 상태를 별도 진실값으로 중복 저장하지 않습니다.
- 답변 수정 허용 기간과 상대가 끝내 답하지 않을 때의 공개 예외는 제품 정책 확정이 필요합니다. 현 설계 초안은 **양쪽 제출 전 수정 가능, 양쪽 제출 후 잠금, 한쪽만 제출한 경우 공개 예외 없음**을 기본안으로 둡니다.
- 추억 보관함의 날짜별 문답은 완료된 `daily_questions`에서 조회합니다. 문답과 무관한 독립 사진 기록이 확정될 때만 별도 `memories` 테이블을 추가합니다.

## 응원·알림·시험·설정

| 영역 | 제안 테이블과 핵심 규칙 |
| --- | --- |
| 콕 찌르기 | `pokes`: `family_id`, `sender_id`, `recipient_id`, 문구, 시각. 상대가 미답변인 질문과 연결할 수 있으며 중복 전송 제한을 서버에서 적용합니다. 답변에 남기는 `answer_reactions`와 구분합니다. |
| 알림 | `notifications`: 수신자, 종류, 참조 대상, 생성·읽음 시각. 수신자만 조회·읽음 처리합니다. 푸시 전송 성공 여부와 사용자에게 보이는 알림 자체는 분리합니다. |
| 시험 티켓 | `exam_tickets`: 가족의 완료 문답 5개마다 발급할 차례 번호와 사용 시각. 같은 5개 구간에서 중복 발급하지 않습니다. |
| 도전 | `exam_challenges`: 가족·발신자·수신자·티켓·상태·만료 시각. 대기→수락/거절/취소/만료 전이를 서버에서 제한합니다. |
| 회차와 채점 | `exam_sessions`, `exam_rounds`, `exam_items`, `exam_answers`: 3라운드, 문항별 제출·소요시간·서버 판정·총점을 보존합니다. 정답과 상대 답변의 스냅샷은 제출 또는 시간 초과 전에는 클라이언트에서 조회할 수 없습니다. |
| 칭호 | `titles`, `user_titles`: 칭호 정의와 획득 이력. 서버가 시험 결과에서 부여합니다. |
| 설정 | `user_settings`: 알림 시간·활성화 등 계정 간 동기화할 항목. 글자 크기가 기기별 설정이면 기기 로컬에 둡니다. `push_tokens`는 사용자·기기별로 별도 관리합니다. |

초기 검토에서는 OS 문자 앱을 제안했지만 현재 구현은 카카오톡 공유 흐름을 사용합니다. 이 문단은 설계 변경 이력입니다.

## 접근 정책과 데이터 수명

- 모든 가족 데이터 조회·변경은 `auth.uid()`의 활성 `family_members` 행과 참조 대상의 `family_id`를 함께 확인합니다. 다른 가족의 UUID를 알아도 접근할 수 없어야 합니다.
- 가족, 초대, 질문 배정, 시험 채점처럼 여러 행을 동시에 바꾸는 동작은 제한된 서버 함수로 수행합니다. `SECURITY DEFINER`를 쓴다면 `search_path` 고정과 함수 실행 권한을 명시하고, 호출자 검증을 함수 안에서 다시 합니다.
- 비공개 Storage는 가족/답변을 참조하는 메타데이터 권한과 같은 조건을 적용합니다. 공개 URL을 DB에 영구 저장하지 않습니다.
- 연결 해제·계정 탈퇴 시 **공동 답변과 미디어를 언제 삭제할지** 제품 정책이 아직 정해지지 않았습니다. 두 사람에게 영향을 주므로 삭제 RPC와 보존 기간을 결정하기 전에는 자동 삭제 동작을 구현하지 않습니다. 가족 종료 상태와 삭제 예정 시각을 별도로 표현할 수 있게 설계합니다.
- 초대 코드, 카카오 토큰, Supabase 비밀키, 시험 정답은 앱 로그나 공개 테이블에 기록하지 않습니다.

## 기능별 migration 순서

1. **4단계 가족 연결:** `families`, `family_members`, `family_invites`, 인덱스·RLS·초대 RPC.
2. **5단계 문답:** `questions`, `daily_questions`, `answers`, `answer_media`, `answer_reactions`, `answer_comments`, 비공개 Storage 정책과 답변 공개 함수.
3. **6단계 알림:** `pokes`, `notifications`, `user_settings`, `push_tokens`.
4. **9단계 시험:** `exam_tickets`, `exam_challenges`, `exam_sessions`, `exam_rounds`, `exam_items`, `exam_answers`, `titles`, `user_titles`.
5. **8·10단계 계정 관리:** 연결 해제·탈퇴·보존 정책이 확정된 후 관련 RPC와 정리 작업.

각 단계의 migration은 부모와 자녀 **서로 다른 두 계정**으로 본인/상대/다른 가족 권한을 검사하고, 재실행 후에도 데이터가 유지되는지 확인한 뒤 적용합니다.
