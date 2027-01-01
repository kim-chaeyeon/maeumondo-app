# 출시 점검 — 가족 경계 보완 후 현재 상태

## 최신 상태 — v46 배포 완료
2027-01-01T10:34:55.864314Z Sites v46 성공. [PR #9](https://github.com/kim-chaeyeon/maeumondo-app/pull/9) squash 소스 `f5dab6773dc59c8b6fe67ef03f3e9e78dfbf3dd0`, 정적 배포 소스 `10c4cea39ced0f6e5f9c88f19c11205546feea98`. 공개 URL은 https://maeumondo-family-invite.smartoffer256.chatgpt.site .
공개 HTTP200·HTML 진입경로·진입JS3개 바이트 SHA256 로컬일치 확인. 인증 통합·실iPhone·전체modal frames·실focus 재검증을 뜻하지 않는다. 이전 ‘커밋·배포 전’은 검사 당시 이력이다. 이번 후속 문서는 `docs/microinteraction-release`에서 관리하며 미래 문서 커밋을 기능 소스와 혼동하지 않는다.

[최신 배포 검증](qa/deployment-verification.json).

2027-01-01. 앱 코드 기준 PR #6 병합 `fc6e411`, 문서 작업 `docs/release-career-handoff`, [이슈 #4](https://github.com/kim-chaeyeon/maeumondo-app/issues/4). 대상은 iPhone Chrome 웹앱이다. **helper 운영 보완은 적용했으나 전체 출시 준비 완료 판정은 아니다.**

|항목|현재 결과|판정·한계|
|---|---|---|
|가족 경계 helper|migration20270101100549 운영 적용 성공. 활성/보관 가족 구성원 검사 추가, 함수계약·definer·search_path·ACL 유지|두 함수 DDL 적용, 사용자 데이터 DML0|
|격리 DB 검증|PGlite0.6.4/PG19 합성 schema210 assertions, 리더 독립 재실행 통과; 비평 상0·중0|운영PG17.12, auth.uid 모사. pending fixture·실Auth/Storage 미검증|
|운영 후 확인|NULL UID·NULL/zeroUUID에 두 함수 false, guard/owner/ACL 확인|실제 가족별 로그인 행렬 아님|
|운영 REST 익명|사용자 토큰 없이 공개 API키+NULL 인자 POST, 두 함수 HTTP401/42501 거부|인증 사용자 REST 검증 아님|
|33라우트|38파일 중5제외, 비인증 각1초 관찰. 도구오류/pageerror/빈텍스트/넘침0|실제 기능·저장·삭제·전 예외·지연 실패 미확인|
|iPhone 기본4항목|사용자 이번 확인: 코드 진입/키보드/123 disabled/뒤로·재진입·새로고침 정상|공개 사이트 기준 사용자 확인, 에이전트 실기기 실행 아님|
|부모·자녀 흐름|사용자 원문 “이건 문제없이 다 됐어. 전에 테스트 영상 만들떄”. 로그인/역할/5메뉴/완료공개/한 명 답변 잠금 과거 정상 진술|오늘 helper 적용 후 재실행·영상 직접 시청 아님|
|최신 웹 배포|Sites v46 succeeded, 공개HTTP200·script경로/진입JS3개 로컬일치|인증후전체동작·v46 iPhone 재검증 미확인|
|자동 경고|기존5종 유지, health/security/performance complete|경고 전체 해소 아님|
|계정 접근|생성 허가는 있으나 Auth Admin 도구·관리자 키 부재, 원격 계정0|현재 인증 통합 검사 미확인|

원자료: [개발자 격리 검사](qa/family-boundary-results.json), [리더 재검사](qa/family-boundary-root-results.json), [운영 후 검사](qa/db-postcheck.json), [익명 REST](qa/anon-rpc-results.json), [경로 목록](qa/route-inventory.json), [공개 빌드 차이](qa/live-version-check.json). 비밀값·사용자 본문을 포함하지 않는다.

이전 버튼·전환 실측과 전체 작업 이력은 [TEST_LOG](TEST_LOG.md), 승인·역할 근거는 [REVIEW_LOG](REVIEW_LOG.md)에 보존한다. 기존 전환 중앙209.2ms 감소는 격리 Chromium의 제한된 표시 조건 관측이며 실iPhone 성능·부드러움 보증이 아니다. 운영 변경을 실제 계정 권한 전체 통과로 확대하지 않는다.

문서 관리자는 담당 보고와 JSON을 직접 읽고 통합했다. README Notion 홈 공식 fetch 읽기 성공(마지막 편집2026-12-20, verification unverified), 당시 하위 최신 명세 일치·쓰기 권한은 미확인이었다. 이후 사용자 지정 컨설턴트 공유 페이지와 마음온도 상세 페이지에 최신 기록 추가가 성공했다. 인수인계 상태는 [HANDOFF](career/HANDOFF.md)에 기록한다.

## 최신 웹 배포 — 2027-01-01 확정
리더가 Sites v45를 2027-01-01T10:13:56Z에 succeeded로 확인했다. URL: https://maeumondo-family-invite.smartoffer256.chatgpt.site . GitHub 소스 `fc6e4116e9f6983dcd7a4c1f4de5425cb6447e41`, Sites 전용 정적 소스 `60777ce3ff01d720e1fe659a88a7d8a853a1f820`.
`npm run export:web` 통과83파일. 직전 검증 빌드와 index.html의 prepare-web 아이콘/theme 태그만 다르고 나머지82파일 동일. 공개 HTTP200, HTML script경로와 진입JS3개의 SHA256이 로컬과 일치했다. 전체 런타임·인증 흐름을 재검증했다는 뜻은 아니다. 이전 공개 빌드 불일치는 배포 전 이력이다. 사용자 iPhone4항목 확인은 이번 배포 전 공개 버전에서 수행됐으며 v45 재검증으로 바꾸지 않는다.

[배포 세부](DEPLOYMENT.md), [검증 JSON](qa/deployment-verification.json). 이전 불일치 근거는 qa/live-version-check.json과 TEST_LOG에 보존한다.
