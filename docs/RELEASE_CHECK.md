# 병합 후 웹 출시 점검 — 최종 기록

2027-01-01. [이슈 #4](https://github.com/kim-chaeyeon/maeumondo-app/issues/4), 기준 `ff85123c9bf0274f7f18dd97bea098e1e20415a4`, 브랜치 `fix/release-verification`. 사용자 대상은 **iPhone Chrome 웹앱**이다. 현재 실제 검증 환경은 격리 데스크톱 Chromium161 headless390×844이며 iPhone 실물이 아니다. 문서 관리자가 리더·테스터·개발자·설계자 결과를 통합했다. **전체 출시 준비 완료는 아니다.**

|항목|최종 결과|남은 확인|
|---|---|---|
|병합·빌드|PR #3 squash 병합. 현재 SHA 재export83파일과 수정 후 테스트 빌드의 경로·크기·SHA256 동일, 제외0|공개 배포 SHA 일치|
|시작·초대|Tab3px·Space 이동, 빈/짧은 입력 disabled, 차단 오류·입력 보존·재시도 확인|실제 iPhone·외부 인증|
|모의 예외|정확한 RPC synthetic mock expired/used/invalid, slow 호출1회·disabled·readonly 확인|실제 서버 오류와 전 화면 예외 조합|
|비인증4경로|privacy/text-size/reminder/logout 기본 표시·뒤로가기 focus·가로넘침 확인|저장·알림·로그아웃 처리 미실행|
|전환 표시 관측|최종3회차 각3표본 중앙552.1→342.9ms, 차209.2ms. complete=true·failure=null|전체 앱 성능·실기기 FPS·부드러움 개선은 입증 안 됨|
|운영 권한|메타데이터 조회: public19테이블 RLS 활성화, 정책 조건 확인|실제 부모/자녀/타가족 세션 행렬 미확인|
|helper 경계|both_answered/archive_answer_visible 내부 가족 검사 누락 중 위험|실제 노출·유출 재현 아님, 최소 수정안 검토 필요|
|계정 준비|최신 생성 허가 있음. 구문검사·dry-run만 수행, 원격 생성0|Auth Admin 접근·관리자 키 부재; 인증 설정 유지|
|자동 경고|security/performance/health 검사 complete, 조회 범위 health 문제 없음. 경고5종|lint는 취약점 확정 아님, 의도된 RPC/정책 검토 필요|
|네이티브|이번 사용자 대상 아님|향후 네이티브 출시 시 별도 검증|

최종 원자료는 [qa/transition-results.json](qa/transition-results.json). 클릭 capture부터 rAF에서 초대 입력 표시 조건까지 측정했다. 외부 요청 차단·HTTP cache disabled·fresh context이며 첫 rAF 간격은 반드시 제외한다. timeout 실패 판정 보완 후 재실행한 자료다. 이전 회차와 섞지 않으며 방법·키 없는 재현 명령·회차별 수치는 [TEST_LOG](TEST_LOG.md), 허가·검토 이력은 [REVIEW_LOG](REVIEW_LOG.md)에 둔다. 비공개 trace/스크린샷은 원자료에 포함하지 않는다.

경고5종은 anon SECURITY DEFINER1, 유출 비밀번호 보호 꺼짐1, auth RLS initplan1, authenticated SECURITY DEFINER25(상세반환20), 다중 permissive 정책5다. 공식 링크와 조회 근거는 TEST_LOG에 보존했다. 운영 사용자 데이터·계정·스키마 변경0이며 앱 기능 소스 변경 없이 QA harness만 추가했다. 준비한 비공개 환경파일의 관리자 키는 비어 있다.

## 권한 결과와 변경 경계
설계자가 사용자 행·본문·사진·식별자 없이 운영 정책/함수 메타데이터만 읽었다. 바깥 answers/미디어 정책의 가족 조건이 있으므로 helper 누락을 답변 전체 유출로 확대하지 않는다. Data API 노출, 다른 가족 식별자로의 호출, 실계정별 접근은 미확인이다.
후보는 완료 상태 집계의 기존 의미를 보존하면서 helper 내부에서 질문의 가족과 호출자의 활성/과거 가족 소속을 확인하는 방식이다. SECURITY INVOKER 전환 또는 EXECUTE 회수만으로 해결하면 정책 재귀·권한 오류 가능성이 있으므로 원격 변경하지 않았다. 승인 후 격리 데이터로 가족A/B·비회원·익명·활성/보관·답변0/1/2 조합과 관련 읽기 정책을 검증해야 한다.
공식 근거: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), 확인 2027-01-01(설계자 직접 열람). RLS 활성화는 전체 권한 검증 통과와 다르다.

세부 실행·전후 시점은 [TEST_LOG](TEST_LOG.md), 허가·역할·검토는 [REVIEW_LOG](REVIEW_LOG.md)에 둔다. 실제 계정·운영 데이터 변경 없음. 현재 전체 출시 준비 완료로 판정하지 않는다.
