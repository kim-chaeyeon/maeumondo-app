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
