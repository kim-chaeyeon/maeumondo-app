# 마이크로인터랙션 TEST_LOG — 변경 전 결과

# 마이크로인터랙션 변경 전 검증
2027-01-01. 기준 HEAD 281175b2d780f2b1941259a5423e2102f4ee3ffc. Node25.8.2/npm11.11.1. 앱 소스 변경 없음. 후값은 아직 없음.

|항목|방법|전값|후값|판정|
|---|---|---|---|---|
|타입|npm run typecheck|exit0|미실행(변경 없음)|통과|
|UX 회귀|npm run test:ux|18 통과|미실행(변경 없음)|통과|
|버튼 회귀|npm run test:buttons|6 통과|미실행(변경 없음)|통과|
|사진 배치|node tests/media-batch.cjs|빈 목록0회/100사진1회/역순매칭/부분실패 처리 통과|미실행(변경 없음)|통과|
|AI 분기|node scripts/test-ai-server.mjs|13 모의 검사 통과|미실행(변경 없음)|통과|
|기존 웹 dist 크기|Python pathlib 파일 byte 합계|83파일 7,666,952 bytes|미실행(변경 없음)|측정, 목표 없음|
|기존 웹 JS 크기|.js 파일 합계|2,938,174 bytes|미실행(변경 없음)|측정, 목표 없음|
|기존 웹 JS gzip 추정|Python gzip.compress 각 JS 합계|742,095 bytes|미실행(변경 없음)|측정, 실제 HTTP 전송량 아님|
|로딩 시간|브라우저 Performance trace 필요|미측정|미실행(변경 없음)|미확인|
|화면 끊김|목표 전환 경로·기기에서 frame trace 필요|미측정|미실행(변경 없음)|미확인|
|네이티브 설치 크기|release APK/IPA와 설치 기기 필요|미측정|미실행(변경 없음)|미확인|

현재 dist는 기존 export 산출물이며 소스 SHA 및 production 옵션이 일치하는지 확인하지 않았다. 이후 개발자가 최신 production export를 수행했으며 아래 별도 산출물로 기록한다. 앱 설치 크기나 개발 서버 크기로 해석하면 안 된다. 공개 원격 배포 SHA도 미확인이다. 테스터가 새 빌드·설치·서버 데이터 변경을 수행한 것은 아니다.

팀 tester.toml과 양쪽 AGENTS, 앱 package.json, BUTTON_FEEDBACK/UX_STATE_REGRESSION/UX_OPTIMIZATION 관련 내용 및 기존 테스트 스크립트를 읽었다. 일부 긴 출력은 잘렸으므로 모든 문서의 모든 줄을 재검토했다고 주장하지 않는다. 이전 감사에서 검토한 스크립트와 이번 실행은 DB·외부 AI를 모의 객체로 대체한다. 실제 사용자 권한/네이티브 동작/전체 UI 검증의 증명이 아니다. react-test-renderer deprecated 경고 존재.

실행 근거 tool chunk: typecheck421c39, UX5e11e7, buttons374cb8, media86f079, AI5f2edf, 크기c544aa. 테스트 실행 소요 시간은 앱 로딩 시간으로 사용하지 않는다. 아래 추가 시도에서도 브라우저 성능 수치는 확보하지 못했으며 이전 감사의 포커스/320px 화면 결과를 이번 측정으로 재사용하지 않는다.

## 실제 측정 도구 확인과 추가 시도
개발자의 최신 production export /tmp/maeumondo-motion-web을 localhost8765 Python 정적 서버로 제공해 Chrome extension에서 진입 화면을 확인했다. 서버 기본 실행은 sandbox bind PermissionError, 승인된 승격 실행은 성공했다. 프로세스 세션7390은 측정 후 종료했다. 새 패키지 설치 없음.
현재 iab 연결은 unavailable. Chrome read-only evaluate에서 performance.getEntriesByType 호출은 performance undefined 오류로 실패했다. 실제 노출 capabilities는 viewport/management/pageAssets이며 trace나 FPS API가 없다. 로컬 require.resolve 확인 결과 playwright/@playwright/test/puppeteer 미설치. 따라서 Navigation/Paint 3회 수치와 FPS/drop 수치를 얻지 못했다. 도구 호출 시간은 로딩 시간으로 대체하지 않는다.
진입 화면에서 초대 코드 버튼 명칭으로 click 후 AX 확인이 accounts.kakao.com 원점 접근으로 자동 승인 검토에 차단되었다. 인증 세션 노출 가능성과 요청의 외부 인증 금지 범위 때문에 중단했으며 우회하지 않았다. 클릭 의도는 빈 초대 화면이었으나 실제 이동 경로와 원인은 미확인이다. 최초 진입 화면 확인만 이번 실제 브라우저 증거로 사용한다.
최신 export 크기는 개발자 /tmp/maeumondo-motion-developer.md의 실측 자료를 연결하며 위 기존 dist 수치와 구분한다. 브라우저 성능 추적은 승인된 측정 도구 또는 사용자가 직접 수집한 trace로 후속 확인해야 한다.

## 최신 production export — 개발자 실행
리더 허가 후 expo export --platform web --output-dir /tmp/maeumondo-motion-web exit0, prepare-web 미실행. 83파일7,661,726bytes. common JS1,224,659(gzip268,019), entry1,147,447(gzip301,664), html2canvas224,041(gzip66,961). gzip은 메모리 압축 추정이며 실제 HTTP 전송량이 아니다. 기존 dist와 동일 산출물이 아니므로 차이를 최적화 개선으로 해석하지 않는다. 앱 소스 변경 후 측정값은 없으며 APK/IPA 설치 크기와도 구분한다.

판정: 모의 회귀 검사와 산출물 크기는 확인했다. 최신 로컬 export 시작 화면은 실제 확인했다. 로딩 시간·FPS·프레임 드롭은 도구 확인과 호출 시도 후에도 미확인이다. 의도한 초대 이동은 인증 원점 접근 자동 승인 검토 차단으로 확인하지 못했고 원인도 미확인이다. 실제 앱 결함이나 정상 탐색으로 단정하지 않는다. 인증을 더 진행하지 않았고 서버를 종료했다. 코드·DB 변경과 설치는 없다. 범위·설계·디자인·개발 시작 승인은 대기다.


## 허가된 시작 버튼 변경 후 검사 — 결과 확정
기존 표는 변경 전 기록이다. 최신 사용자 허가는 단일 탐색 버튼과 포커스 수정으로 한정한다. 이번 소스의 실제 검사·관찰 결과를 아래에 기록하며 이전 통과와 구분한다. 독립 커밋에 포함할 요약은 [CHANGE_START_FEEDBACK](CHANGE_START_FEEDBACK.md)에 둔다.

후속 확정(2027-01-01): subtle 단일 적용·focus-visible 복원 구현, typecheck·버튼11·UX18·AI13mock·미디어4상황 통과. 최신 로컬 production에서 시작2버튼 Tab focus3px와 코드 입력 Return 이동·빈 확인 disabled를 실제 확인했다. Space/전 화면/네이티브/로딩/FPS는 미확인. 웹산출물+440B, JS+440B, gzip추정742,663→742,752B(+89). 상세 환경·방법·취소/reduced motion 한계는 [독립 변경 기록](CHANGE_START_FEEDBACK.md)에 있다. 과거 A/B미구현·코드0·허가대기는 이전 조사 시점이며 이번 제한 범위 개발 허가와 결과를 대체하지 않는다. 배포·전체 출시 승인은 아니다.


## 병합 후 출시 점검 — 2027-01-01 검토본
기준은 PR #3 squash 병합 `ff85123c9bf0274f7f18dd97bea098e1e20415a4`, 작업 브랜치는 `fix/release-verification`이다. 앞선 미확인·도구 미설치는 당시 기록으로 보존한다. 현재 대상은 사용자가 정정한 **iPhone Chrome 웹앱**이며 네이티브 설치 앱이 아니다.

|항목|이번 방법·확인 사실|판정·한계|
|---|---|---|
|격리 측정 도구|리더 보고: 사용자 선택 1 허가 후 `/tmp/maeumondo-qa-tools`에 Playwright1.66.1·Chromium161.0.8219.4(v1260) 설치, 패키지19MB·브라우저604MB|설치 완료. 앱 의존성·전역 설정 변경 없음. UI·성능 최종 실측 수신 대기|
|이전 CUA 시도|테스터 localhost8765 시작 후 AX 조회가 인증 원점 접근 자동 검토에 차단되어 종료|이 시도는 버튼 입력 전 차단. 앞선 클릭 후 차단과 별도이며 원인 미확인. 새 승인된 측정 경로와 구분|
|운영 권한 메타데이터|설계자 SELECT4회로 테이블·정책·함수 메타데이터 확인: public 일반테이블19개 RLS 활성화, 함수29개 SECURITY DEFINER·빈 search_path|설정 확인. 사용자 행·계정·사진 열람 및 권한 행렬 실행 없음|
|권한 helper 경계|`both_answered`·`archive_answer_visible`의 authenticated 실행 권한 및 함수 내부 호출자 가족 검사 누락 확인|중 위험. 외부 테이블 RLS의 가족 검사와 구분. 실제 Data API 호출·타가족 정보 유출 재현 아님|
|네이티브 환경|개발자 Xcode/Android SDK·simctl/adb·네이티브 빌드·활성 원격 시뮬레이터 없음 확인|현재 웹 대상에 네이티브 실행은 해당 없음. iPhone 실물 Chrome 검증을 대체하지 않음|

이번 최종 결과와 미확인 목록은 [출시 점검](RELEASE_CHECK.md)에 통합한다. 현재 로딩/FPS 및 새 UI 결과는 확정 전이다. 운영 데이터·계정·스키마 변경 없이 점검하며 수정·배포·전체 출시 완료를 의미하지 않는다.


## 후속 실측·허가 갱신 — 최종 빌드 대조 전
사용자가 전체 테스트·테스트 계정 DB 직접 생성·필요한 무료 진행을 허가했다고 리더가 전달했다. 이전 계정 쓰기 금지는 당시 범위다. 현재 Auth Admin API 도구와 관리자 키가 없고 기존 signup 이메일 확인 설정을 유지하므로 안전하게 로그인 가능한 계정을 생성하지 못했다. 개발자 준비 스크립트는 구문 검사·dry-run만 수행했고 원격 계정 생성0이다. Auth 스키마에 가짜 행을 만들거나 인증 설정을 낮추지 않았다. 비밀 파일 내용은 기록하지 않는다.

테스터 최신 보고: Playwright1.66.1·Chromium161 headless390×844에서 두 버튼 Tab3px·Space 초대 이동, 빈/짧은 코드 disabled, 네트워크 차단 오류/입력 보존/재시도 통과. 정확한 RPC synthetic mock의 expired/used/invalid 문구와 slow 호출1회·버튼 잠금·readonly 입력을 확인했다. 실제 서버 응답 검증은 아니다. privacy/text-size/reminder/logout 비인증4경로 기본 표시·뒤로가기 focus·가로넘침 없음 확인. 저장·알림·로그아웃 처리 미실행. 리더는 focus 이미지를 직접 확인했다.

전환 실측은 old/new 각각3회(총6회), fresh context·외부 요청 차단·HTTP cache disabled·동일 localhost/headless 조건이다. document click capture의 performance.now부터 rAF에서 /invite/code URL과 초대 코드 input 양수 높이가 확인될 때까지: old540.4/555.1/552.9ms(중앙552.9), new333.8/335.6/338.1ms(중앙335.6), 중앙차217.3ms. 표시 조건 관측이며 실제 iPhone·전체 앱·운영망 성능 개선이 아니다. 전환 rAF33.33ms 초과 old0/0/0·new0/0/1은 실제 드롭프레임이 아니며 부드러움 개선을 입증하지 않았다.

loadEventEnd fresh3회147.2/68.8/73.1ms, 같은 context 반복3회65.1/55.2/41.5ms. route로 캐시가 비활성화되어 cold/warm 비교가 아니며 사용가능 완료·LCP도 아니다. 오류 정지 화면 rAF120간격 평균16.666ms·최대16.8ms·33.33초과0은 전환 FPS가 아니다. 실제 iPhone Chrome과 인증 후 전체 화면은 미확인이다.

병합 SHA 재export/hash 대조와 저장소 재현 harness의 최종 결과는 수신 대기다. 현재 표의 실측 대기 표시는 이 추가절에서 확인한 제한 범위에 한해 갱신한다.


## 최종 결과 확정 — 2027-01-01
위 검토본/수신 대기 표시는 중간 상태다. 개발자가 병합 기준 ff85123 재export83파일을 기존 수정 후 테스트 빌드와 경로·크기·SHA256으로 대조해 제외0·차이0을 확인했다. 공개 배포나 실제 iPhone 버전 일치는 별개다.
테스터가 저장소 `scripts/qa/release-ui.cjs`를 추가하고 구문 검사 및 실제6표본 실행 exit0을 확인했다. 기능 소스·앱 의존성 변경은 없고 테스트 harness만 추가했다. 재현 회차 baseline537.9/564.4/550.6ms, current343.4/339.3/340.3ms, 중앙550.6→340.3ms(210.3 감소). 이전 회차552.9→335.6과 섞지 않는다. [공개 원자료](qa/transition-results.json)는 숫자·빌드 태그·방법 설명만 담고 비공개 trace/스크린샷은 포함하지 않는다. 최초 frame interval은 시간기준 차이 때문에 해석에서 제외한다. 이번 관측으로 실제 iPhone·부드러움·전체 앱 성능을 보증하지 않는다.

리더의 Supabase 경고 조회는 security/performance/health 검사가 complete, 이 조회 범위 health 문제 없음이다. 아래는 자동 lint 경고이며 취약점 확정이 아니다.

|경고 종류(5종)|반환 수·검토 상태|공식 설명|
|---|---|---|
|anon SECURITY DEFINER|preview_family_invite1, 의도된 미리보기 RPC 경계 검토|[0028](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable)|
|유출 비밀번호 보호 꺼짐|1, 설정 경고이며 계정 유출 확인 아님|[password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)|
|auth RLS initplan|answers 보관 정책1, 성능 검토 후보|[0003](https://supabase.com/docs/guides/database/database-linter?lint=0003_auth_rls_initplan)|
|authenticated SECURITY DEFINER|25, 상세 반환20개; 전수 함수 안전성 판정 아님|[0029](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable)|
|다중 permissive 정책|5, 정책 합산 의도 검토|[0006](https://supabase.com/docs/guides/database/database-linter?lint=0006_multiple_permissive_policies)|

확인일2027-01-01, 리더 조회 근거. 의도된 RPC/정책 권한을 무작정 회수하지 않았다. helper 중 위험과 실계정별 권한 검증은 미해결·미확인이다. 최신 생성 허가는 있지만 관리자 Auth 경로/키 부재로 원격 계정 생성0이다. 기존 사용자 데이터 변경0, 인증 설정 변경0. 전체 출시 점검 완료/배포 완료로 판정하지 않는다. 후속 Git/PR 상태는 실제 생성된 이력으로 확인하며 현재 새 PR 링크를 만들지 않는다.

### 키 없이 재현하는 명령
앱 루트에서 실행한다. 격리 Playwright와 두 로컬 production export가 필요하다. 전체 UI 검사를 재실행하는 명령은 아니다.
```sh
PLAYWRIGHT_MODULE_PATH=/tmp/maeumondo-qa-tools/node_modules/playwright \
PLAYWRIGHT_BROWSERS_PATH=/tmp/maeumondo-qa-tools/browsers \
QA_WEB_ROOT=/tmp/maeumondo-feedback-web \
QA_BASELINE_ROOT=/tmp/maeumondo-motion-web \
QA_OUTPUT_DIR=/tmp/maeumondo-qa-public-evidence \
node scripts/qa/release-ui.cjs
```
loopback만 사용·외부 요청 차단·개인 프로필 없음·context 저장소 분리·finally 서버/브라우저 종료.


### 실패 판정 보완 후 최종 재실행(3회차)
테스터가 timeout 표본에서도 exit0이 가능했던 harness의 실패 판정을 보완하고 재실행했다. 공개 원자료는 이번 최종 회차로 갱신했으며 `complete=true`, `failure=null`, 표본6개다. baseline552.1/549.6/558.8ms(중앙552.1), current342.9/342.4/344.2ms(중앙342.9), 중앙차209.2ms. 이전 1회차217.3ms·2회차210.3ms와 분리한다. 첫 rAF 간격은 시간기준 차이 때문에 분석에서 반드시 제외한다. 동일한 제한된 headless 표시 조건 측정이며 실기기 FPS·앱 전체 성능 개선은 아니다.
실제 테스트 계정 생성은0이다. 최신 허가는 있으나 준비한 비공개 환경파일의 관리자 키가 비어 있어 Auth 관리 접근 제약이 남았다. 비밀값은 기록하지 않는다. 전체 사용자 흐름·실계정 권한·iPhone 실물 검증은 미확인으로 유지한다. 문서 결과 수신 대기는 종료했으며 전체 출시 준비 완료를 뜻하지 않는다.


## 가족 경계 보완·추가 출시 점검 — 2027-01-01 후속 확정
기준 PR #5 병합049bfd3 이후 `fix/family-boundary-verification`, 기존 이슈 #4 후속이다. 사용자의 남은 위험 개선 요청에 따라 진행했다. 앞선 함수 수정 미적용·실물 미확인 표시는 당시 상태이며 아래 결과로 해당 범위만 갱신한다.

|구분|이번 결과|한계·판정|
|---|---|---|
|helper 구현|both_answered 활성 가족 현재 구성원, archive_answer_visible 닫힌 가족 과거 구성원 검사 추가. 정확히 답변2개·함수 계약·definer·빈 search_path·ACL 유지|기존 의미 보존을 의도한 최소 보완|
|격리 DB|PGlite0.6.4 PostgreSQL19 WASM, 개발자210 assertions와 리더 독립210 통과. 타가족 completion true→false, 정당8caller SELECT 동일·반응/댓글 INSERT 허용/거부·fixture 집계 보존|auth.uid 모사·최소 schema, 운영PG17.12와 차이. pending 가족 fixture·실Auth/JWT/REST/Storage 미검증|
|비평|소스·결과 독립 검토 상0·중0, INSERT 검증 누락 해소|전체 서비스 안전성 보증 아님|
|운영 반영|리더 apply_migration success, name family_completion_membership/version20270101100549. 두 함수 DDL 실제 적용|사용자 데이터 DML0, 계정 생성0. 과거 ‘DB변경0’은 이번 DDL 이전 기록|
|운영 후 검사|SELECT로 null UID 확인, 두 함수 NULL/zeroUUID 입력 false, membership guard 존재, owner postgres/definer/search_path/ACL 유지|실제 부모·자녀·타가족 로그인 세션 행렬은 미확인|
|자동 경고|후속 health/security/performance complete, 기존5종 경고 유지|전체 경고 해소 아님|
|비인증 경로|38파일 중 layout1/dev3/auth callback1 제외,33라우트 직접 방문. 각1초·390×844·외부요청차단. 도구검사실패/pageerror/빈텍스트/가로넘침0|저장·삭제·권한·전 예외·지연 실패 정상 판정 아님|
|iPhone Chrome|사용자가 공개 사이트에서 시작→코드 진입, 키보드,123 입력 disabled,뒤로/재진입/새로고침4항목 모두 정상이라고 답변|사용자 직접 확인. 에이전트 실기기 실행 아님. 공개 JS common/entry 경로가 로컬 검증 빌드와 달라 최신 로컬 수정 검증으로 대체 불가|
|실계정 준비|허가는 있으나 Auth Admin 도구·관리자 키 부재, 원격 계정 생성0·인증설정 유지|접근 제약으로 로그인 이후 검증 미완료|

앱 기능 소스 변경 없이 migration·QA scripts 범위로 보완했고 배포는 하지 않았다. 실제 iPhone 연결은 devicectl 실행 불가·USB 조회에 표시 없음으로 에이전트 직접 접근 미확인이다(물리적 부재 단정 아님). 전체 출시 준비 완료는 아니다.
근거: [격리 결과](qa/family-boundary-results.json), [리더 재실행](qa/family-boundary-root-results.json), [33라우트 원자료](qa/route-inventory.json), [공개 빌드 비교](qa/live-version-check.json). JSON에는 사용자 데이터·비밀값이 없으며 비공개 trace는 포함하지 않는다.
문서 관리자가 실제 읽은 자료는 담당 결과보고·안전JSON·기존 문서·역할/협업 규칙이다. 개발자는 역할/양쪽AGENTS·README·RELEASE_CHECK·ACCOUNT_LIFECYCLE·관련 함수/정책 migration을 읽고 구현했다. 테스터는 역할/앱규칙·README·이전 UI 보고를 읽고 경로 검사를 실행했다. README의 Notion 홈을 공식 fetch로 직접 읽기 성공(마지막 편집2026-12-20, verification unverified). 홈의 하위 명세 링크 존재를 확인했으나 이번 하위 문서 최신 일치·쓰기 권한은 확인하지 않았고 외부 쓰기0이다.

로컬 migration 최종명은 `20270101100549_family_completion_membership.sql`이며 원격 이력에 맞춰 파일명·테스트 참조만 갱신했다(SQL본문 동일, history repair0). 갱신 후 node 구문 검사·210 assertions 재통과. [운영 후 확인 JSON](qa/db-postcheck.json)은 리더 직접 실행 근거다. 당시 추가 답변은 대기였으며, 아래 후속 사용자 진술에서 과거 영상 제작 당시 결과를 확인했다. 현재 변경 후 재실행은 미확인이다.

운영 REST 비인증 추가 검증: 리더가 공개 API키만 사용하고 사용자 토큰 없이 두 helper에 NULL 인자로 POST해 각각 HTTP401/error42501 거부를 확인했다. 실제 데이터 조회0이며 인증된 사용자 통합 검증은 아니다. [안전한 원자료](qa/anon-rpc-results.json).

사용자 후속 원문: “이건 문제없이 다 됐어. 전에 테스트 영상 만들떄”. 부모·자녀 로그인/역할/5메뉴/양쪽 완료 공개/한 명 답변 잠금은 **과거 영상 제작 당시 정상이라는 사용자 진술**로 기록한다. 이번 운영 helper 적용 후 재실행이나 에이전트의 영상 직접 시청 근거는 아니다. 앞서 이번 요청에서 정상으로 답한 iPhone 기본4항목과 구분하며, 현재 변경 후 인증 통합은 미확인으로 유지한다.


## 마이크로인터랙션 후속 최종 검사 — 2027-01-01
이슈 #8·fix/microinteraction-followup·시작 HEAD86b35e. 코드5파일과 QA3파일 구현 후 커밋·배포 전 기록. 타입검사, Loading+Provider3시나리오, navigation 합성흐름, Skeleton race, UX18·buttons11 최종 통과. 모의 테스트를 실제 프레임으로 해석하지 않는다.
재현·수정: (1) live true 뒤 늦은 초기false가 shimmer를 켜는 실제 컴포넌트 실패→changed 방어 후 통과(1회). (2) 실제 웹 BottomNav aria-selected 전부null→명시속성 후 my true/나머지false(1회).
격리 Chromium390×844·외부abort·no-preference/reduce에서 memories→my, preview 추억선택 유지, 뒤로memories 확인. 가로넘침/pageerror 없고 최종본문 존재. no-preference 중간 opacity/translateY 표본 각10, reduce 각0. [안전 요약](qa/microinteraction-verification.json). 실focus/스크린리더·전체modal frame·실iPhone·실Auth는 미확인. childmount1 모의·기존useFocusedTask회귀는 전체 중복fetch 부재 증명 아님.
/my 500ms 빈본문은 baseline 동일조건에서도 재현됐으며1.9초 관찰시 양쪽 복구했다. 영구blank 신규결함으로 판정하지 않지만 정확한 빈상태 지속시간은 미측정이다.
production export 성공(prepare-web 미실행). v45 정적 산출물 대비 파일83→84, 전체7,662,269→7,673,306B(+11,037), JS2,939,639→2,943,083B(+3,444), gzip추정742,752→744,042B(+1,290). 디스크 크기·압축추정이며 실제전송/설치크기·성능개선 아님; prepare-web 조건 차이 존재.
테스터가 역할/양쪽AGENTS·해당 코드/문서를 읽고 수행, 개발자가 소스 수정. 서버·브라우저 종료. 비공개원자료/trace는 공개하지 않는다.

리더 후속 배포용 확인: `npm run export:web` 성공. 검사한 micro-web-final과 배포용dist84파일 중83개 SHA 동일, index.html만 기존 prepare-web 메타태그 차이. 배포 완료가 아니라 배포용 산출물 일치 확인이다.


## 이슈 #12 — 텍스트 입력 초점 테두리 보완(배포 전)
2027-01-01, fix/text-input-focus-outline. 사용자 요청은 글 입력의 굵은 테두리 제거이며 공통 _layout.tsx CSS1파일과 QA1파일 변경이다. 최신 로컬 dist, 격리 Playwright1.66.1/Chromium161·390×844·외부요청차단·개인프로필 없음. QA 구문 검사·실행exit0, typecheck·버튼11·UX18 통과(react-test-renderer deprecated 경고).
실제 앱 시작버튼 Tab3px solid 유지, Space로 초대코드 이동·ABC 입력 보존·outline none·짧은코드 확인disabled 확인. 나머지 textarea/text/email/password/tel/number/search/url/contenteditable=true는 정확한 공통CSS를 추출한 DOM fixture의 클릭·타이핑·Tab복귀 검사다. fixture button/link/checkbox3px 유지, disabled input 편집불가 확인. [14결과행](qa/input-focus-results.json).
실iPhone·인증 후 전체화면 미확인. 입력종류 검증을 전 화면 전수검사로 확대하지 않는다. 기존 border/caret 유지의 소스확인과 전체화면 시각비교는 별개다. 계정·DB·의존성 변경 없음, 서버/브라우저 종료. 실행: `PLAYWRIGHT_MODULE_PATH=/tmp/maeumondo-qa-tools/node_modules/playwright PLAYWRIGHT_BROWSERS_PATH=/tmp/maeumondo-qa-tools/browsers node scripts/qa/test-input-focus.cjs` (QA_WEB_ROOT/QA_OUTPUT_DIR 선택).

이슈12의 배포 전 표시는 검사 당시 이력이다. 이후 PR13 병합·Sites v47 배포·공개 진입JS 일치 확인 완료. 최신 소스·배포 범위는 [DEPLOYMENT](DEPLOYMENT.md)를 따른다.


## 이슈15 서버 응답 기준선
2027-01-01 perf/server-response-baseline. 테스터HTTP fresh10·keepAlive10·health5, 리더 누적DB통계·EXPLAIN5를 별도로 확보했다. 비평 재계산 일치·상0중0. [PERFORMANCE](PERFORMANCE.md)에 조건/표본/공식출처/미확인 원인을 통합했다. DB병목 입증 못해 코드·DB 최적화 없음, 비용절감 전후 없음. 운영사용자행 읽기쓰기·새계정·유료호출0.
