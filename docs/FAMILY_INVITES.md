# 4단계 가족 초대 API·DB 계약

적용일: 2026-12-18. 대상은 홈 화면 진입 전의 시작·초대·가족 연결 흐름입니다.

## 실제 저장 구조

`202612180001_family_invites.sql`을 Supabase 프로젝트에 적용했습니다. `families`, `family_members`, `family_invites`가 추가되었습니다. 질문·답변·홈 데이터는 이 단계에서 만들지 않았습니다. `family_members.nickname_for_partner`는 **그 행의 사용자가 상대에게 붙인 애칭**입니다.

이번 SQL은 Supabase SQL Editor에서 직접 적용했습니다. 원격에 `supabase_migrations.schema_migrations`가 아직 없으므로, 나중에 Supabase CLI의 `db push`를 시작할 때 이미 적용된 `profiles`와 가족 migration을 기준선으로 등록해야 합니다. 기존 SQL을 그대로 다시 실행하면 테이블 중복 오류가 납니다.

- 활성 구성원은 사용자당 한 가족, 가족당 부모 한 명·자녀 한 명으로 제한합니다.
- 초대 코드는 12자리 대문자 16진수이며, 서버에는 SHA-256 해시만 저장합니다. 유효기간은 7일이고 한 번만 수락할 수 있습니다. 재발급하면 이전 코드는 사용할 수 없습니다.
- 가족·구성원 조회는 활성 가족 구성원에게만 허용합니다. 생성·수락·재발급은 인증 사용자 확인과 DB 트랜잭션을 거치는 RPC만 수행합니다.
- 앱은 코드 원문을 공유와 재방문을 위해 기기 저장소에 보관하고, 연결 완료 후 지웁니다.

## RPC

| 함수 | 호출자 | 요청 | 결과 |
| --- | --- | --- | --- |
| `create_family_and_invite` | 로그인 사용자 | `p_role: parent\|child`, `p_nickname: 1~20자` | `family_id`, `code`, `expires_at` |
| `preview_family_invite` | 로그인 전·후 | `p_code` | `status: valid\|invalid\|expired\|used`, 유효하면 초대자·수신자 역할과 만료 시각 |
| `accept_family_invite` | 로그인 사용자 | `p_code`, `p_nickname: 1~20자` | 서버가 확정한 `family_id`, `role` |
| `get_my_family` | 로그인 사용자 | 없음 | 현재 가족 상태·본인 역할·상호 애칭. 가족이 없으면 `null` |
| `reissue_family_invite` | 대기 중인 초대자 | 없음 | 새 `code`, `expires_at` |

수락 때 앱이 보낸 사용자 ID나 역할은 사용하지 않습니다. 본인이 만든 초대장, 이미 다른 가족에 속한 계정, 만료·사용 완료 코드는 거절합니다. SQL 오류 코드는 `AUTH_REQUIRED`, `INVALID_ROLE`, `INVALID_NICKNAME`, `ALREADY_IN_FAMILY`, `INVITE_INVALID`, `INVITE_EXPIRED`, `INVITE_USED`, `SELF_INVITE`, `NO_PENDING_FAMILY`, `NOT_INVITER`입니다.

## 화면과 검증

시작 화면에서 초대 코드를 입력할 수 있습니다. 초대자는 역할·애칭 설정 → 초대장 생성 → OS 공유 또는 코드 복사 → 연결 대기 → 연결 완료로 이동합니다. 공유 문구에는 앱 링크와 코드가 함께 들어가며, 앱이 없는 경우 코드를 직접 입력할 수 있습니다. 수신자는 코드 확인 → 카카오 로그인 → 애칭 설정 → 수락 → 연결 완료로 이동합니다. 대기 화면은 5초마다 가족 상태를 다시 확인합니다. 홈·첫 질문 버튼은 다음 기능 단계까지 안내만 표시합니다.

- 확인됨: 웹 빌드·타입 검사, 원격 테이블 3개 생성, 트랜잭션 안에서 초대 생성·미리보기·대기 상태 조회 후 롤백, 잘못된 코드 화면.
- 남음: 서로 다른 실제 계정·휴대폰에서 전체 초대·수락·같은 `family_id` 확인, 만료·중복 수락의 원격 재검증. 휴대폰 카카오 로그인 자체도 개발 빌드 검증 전입니다.
