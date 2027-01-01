# 기술 문서 안내

프로젝트 소개와 핵심 판단은 [루트 README](../README.md)에서 볼 수 있습니다. 문서는 현재 계약과 당시 작업 기록을 구분합니다.

## 면접관을 위한 핵심 사례

[주요 트러블슈팅](KEY_TROUBLESHOOTING.md) — 연결 해제와 기록 접근, 탈퇴 권한 오류, 시험 결과 복원, 사진 요청 최적화를 원인·해결·검증·한계로 정리했습니다.

## 현재 기능·데이터 계약

| 문서 | 내용 |
| --- | --- |
| [아키텍처](ARCHITECTURE.md) | 계층별 책임, 데이터 관계, RPC, 백엔드 구성 |
| [가족 초대](FAMILY_INVITES.md) | 초대 생성·수락과 서버 데이터 |
| [AI 연결](AI_SETUP.md) | 4개 AI 기능, 전송 범위, 캐시, 오류 처리 |
| [시험·칭호·알림](EXAM_TITLES_AND_NOTIFICATIONS.md) | 최신 시험 결과, 칭호, 읽지 않은 알림 |
| [계정 수명주기](ACCOUNT_LIFECYCLE.md) | 로그아웃·해제·재연결·탈퇴와 기록 보존 |
| [최적화·UX](UX_OPTIMIZATION.md) | 검색·가상화·스켈레톤·사진 상태, 측정 한계 |
| [시연영상](DEMO.md) | 챕터, 녹화 범위, 개인정보 가림 |
| [문서 정리 검증](PORTFOLIO_VALIDATION.md) | 이번 변경 범위와 재실행한 검사 |

## 설계·수정 이력

- [전체 트러블슈팅](../TROUBLESHOOTING.md): 시간순 기록. 당시 ‘미적용’ 상태는 후속 항목에서 변경될 수 있습니다.
- [초기 ERD 검토](DB_ERD_REVIEW.md): 설계 초안. 현재 스키마는 migration과 아키텍처 문서를 참고합니다.
- [Figma 대조](FIGMA_SCREEN_AUDIT.md), [설정 화면 수정](SETTINGS_DESIGN_FIX.md): 작업 당시 확인한 화면과 미검증 상태.
- [배포 기록](RELEASE_2026_12_19.md): 배포별 변경·검증 기록. 최신 상태 전체를 보증하는 문서가 아닙니다.
- [Figma 시안](https://www.figma.com/design/eDTD6LUKsaWrM13cK9uV5T/?node-id=16-1403), [Notion 기획](https://app.notion.com/p/439c6e603765814299b4cc30ac4d3acf): 외부 자료. 열람 권한이 필요할 수 있습니다.

Notion의 초기 미구현 표와 현재 저장소가 다른 부분은 [아키텍처의 변경점](ARCHITECTURE.md#현재-제품과-초기-설계의-차이)에 정리했습니다.

- [모달·재진입 UX 상태 오류 점검](UX_STATE_REGRESSION.md): 2026-12-20 수정 및 회귀 테스트.

- [온보딩 로딩 개선](ONBOARDING_LOADING.md): 첫 화면 캐릭터 예외, 화면별 스켈레톤과 폼 유지, 검증 범위.

- [사진 URL 발급 실측](MEDIA_BENCHMARK.md): 실제 사진 2장, 전후 각 20회, 원자료·편차·해석 한계.


## 2027-01-01 비기능 감사 추가 기록
기존 본문은 당시 기록으로 보존한다. 이번 범위·개선 후보는 [PRD](PRD.md), 역할별 근거·승인 상태는 [REVIEW_LOG](REVIEW_LOG.md), 이번 검사 결과는 [TEST_REPORT](TEST_REPORT.md)를 따른다. 기능·DB·디자인 구현 변경은 없다.
