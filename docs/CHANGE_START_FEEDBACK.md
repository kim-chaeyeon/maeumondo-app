# 시작 화면 탐색 버튼·포커스 변경 기록

상태: 구현과 아래 제한 범위 검증 완료, 디자인 소스 검토 완료. 이번 변경만 독립 기록하며 기존 미커밋 문서10개는 이번 커밋에서 제외한다.

## 허가와 Git 기준
요청 요지: 코드 수정, 조사 결과 중 적합한 안 선택, 테스트와 Git pull·변경 기록 작성. 리더는 이미 제시한 단일 ‘코드 입력하기’ 파일럿과 포커스 범위의 선택·개발 허가로 확인했다. 전체 출시·새 기능·배포 허가로 확대하지 않는다.
브랜치 `fix/start-feedback-focus`. 리더의 `git pull --ff-only origin main` 결과 `Already up to date`. [이슈 #2](https://github.com/kim-chaeyeon/maeumondo-app/issues/2). 아래 검증은 커밋 전 기록이며 최종 커밋·PR 상태는 Git 이력과 연결된 PR에서 확인한다.

## 선택한 명세와 이유
디자이너 권고는 timing .98, pressIn70ms/release120ms, cubic(.23,1,.32,1), overshoot 없음이다. 기존 의존성과 짧고 예측 가능한 반응을 사용한다. spring의 물리값 조정·가변 종료에 따른 이점은 이번 범위에서 입증되지 않았다. 더 빠르거나 부드럽다는 실측 결론은 아니다.
대상 `src/app/index.tsx`의 ‘코드 입력하기’ → `/invite/code` 하나는 추가195ms 대기 없이 탐색하도록 구현했다. 기존 실행 전 예약 취소 구간이 사라지는 의도된 변경이며 실행 후 탐색 취소를 보장하지 않는다. onPress 이전 취소·disabled·unmount·중복 호출 보호는 검증할 조건이다. 다른 버튼의195ms와 웹 immediate 예외는 보존한다.
focus-visible은 #35241E 3px, offset0, 키보드 초점 하나만 표시한다. 클릭 영역은 기존 크기·최소44px 유지. reduced motion에는 scale·추가 대기 없이 같은 동작·초점 표시를 유지한다. 모달·탭·로딩·폰트·브랜드·DB 변경은 범위 밖이다.

## 근거·결과
디자이너가 실제 조회한 Figma: 파일 eDTD6LUKsaWrM13cK9uV5T, 코드 버튼288:2145(265×48), primary focus288:2170(3px OUTSIDE), secondary288:2173, offset0 명세288:2192. [Figma 검토 섹션](https://www.figma.com/design/eDTD6LUKsaWrM13cK9uV5T/?node-id=288-2136). 초기 offset2 제안은 철회했다.
공식 참고(앞선 조사 확인2027-01-01): [Reanimated spring](https://docs.swmansion.com/react-native-reanimated/docs/animations/withSpring/), [접근성](https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/). 문서 관리자는 `/tmp/maeumondo-motion-design-final.md`와 현재 문서를 직접 읽고 담당자 근거를 통합했다.

| 항목 | 변경 전 → 변경 후 / 방법 | 판정·한계 |
| --- | --- | --- |
| 구현 | BouncePressable.tsx에 default/subtle 선택, index.tsx115에 subtle 한 곳 적용, _layout.tsx12 focus-visible 복원 | default195ms·웹 immediate 유지. 전역 focus CSS이나 전 화면 검증 아님 |
| 타입 | npm run typecheck 통과 | 런타임 전체 아님 |
| 버튼 | 6→11 통과, npm run test:buttons | tester가 scripts/test-button-feedback.cjs에5개 추가 |
| UX·AI·미디어 | UX18·AI13 모의 분기·미디어4상황 통과 | 실DB·외부AI 정상 증명 아님 |
| 실제 Chrome | 최신 production localhost8765, Tab으로 시작2버튼 순차 focus,3px solid rgb(53,36,30) 육안·computed 확인 | 이2버튼 범위 통과, 전 화면 아님 |
| 실제 Return | 코드 입력 버튼에서 Return→/invite/code,빈 입력·확인 disabled 확인 | 외부 인증 없이 종료. Space 미확인 |
| production export | expo export --platform web --output-dir /tmp/maeumondo-feedback-web exit0 | prepare-web 미실행, 배포 아님 |
| 전체 파일 크기 | 같은 방식 export83파일,7,661,726→7,662,166B(+440) | 웹 산출물 크기, 실제 다운로드·설치 크기 아님 |
| JS 크기 | 2,939,199→2,939,639B(+440) | 기준 /tmp/maeumondo-motion-web |
| gzip 추정 | Python gzip.compress 각 JS합742,663→742,752B(+89) | 실제 HTTP전송량 아님. 오래된 dist742,095와 비교하지 않음 |
| 로딩·FPS·네이티브 | 미확인 | performance/trace 미노출, 성능 향상 주장 불가 |

환경: 2027-01-01, fix/start-feedback-focus, Node25.8.2/npm11.11.1. 테스터 직접 실행·관찰 결과를 `/tmp/maeumondo-implementation-tests.md`에서 문서 관리자가 읽어 통합했다. react-test-renderer deprecated 경고 존재. 테스트 서버6743은 종료했다. 외부 인증·계정/DB 변경·패키지 설치 없음.
추가 모의5개는 즉시1회/잠금·해제 후 재입력, onPressIn 없는 활성화, 취소/disabled, unmount, reduced motion 경로를 다룬다. 모의 keyboard 명칭은 실제 DOM Enter/Space가 아니다. reduced motion은 기존 즉시 잠금 해제 계약이므로 모든 연타 차단을 보장하지 않는다. 실제 Return 관찰은 별도 근거다.
기획·비평의 독립 diff 검토는 코드 상0, 문서 중1(과거 미구현/허가대기와 최신 시점 구분)이며 이번 추가 기록으로 현재 사실을 구분했다. 출시·네이티브·전 화면·실제 다운로드/성능은 미확인, 최종 커밋·PR 상태는 Git 이력과 연결된 PR에서 확인한다.

70/120ms는 명세이며 프레임 실측값이 아니다. 모의 애니메이션 검사는 체감 부드러움을 증명하지 않는다. 이전 성능 로그를 이번 변경 후 값으로 재사용하지 않는다.

디자이너 최종 검토: 소스3개 diff와 테스트 보고를 읽고 명세 일치를 확인했다. 직접 스크린샷을 본 것은 아니며 시각 실행 결과는 테스터에게 귀속한다. 실제 버튼 폭312×scale과 Figma265의 기존 차이는 유지했고 이번 resize는 없다. 부모/자녀 실계정 권한·네이티브·로딩/FPS·전체 예외는 미확인으로 출시 준비 완료가 아니다.


## 후속 문서 Git 반영 요청 — 2027-01-01
사용자 원문: “깃풀이랑이런것도다해줘”. 리더는 앞서 보존한 우리 작업 문서10개를 별도 docs 커밋으로 정리하고 원격에 반영하는 요청으로 확인했다. 위의 ‘문서10개 커밋 제외’·‘로컬만/커밋·푸시 없음’은 각 작성 당시 상태이며 이번 후속 반영 범위를 제한하는 현재 결정이 아니다.
이번 시작 기준은 `fix/start-feedback-focus`, HEAD `102306e9e7d12b00d331008279e76c111401bc9a`다. 리더의 이번 pull 결과도 `Already up to date`였다. 실제 [PR #3](https://github.com/kim-chaeyeon/maeumondo-app/pull/3)이 있다. 문서 후속 커밋·원격 반영의 최종 상태는 Git 이력과 이 PR에서 확인한다. 이 기록은 병합·배포·출시 승인이나 Notion 반영 완료를 뜻하지 않는다.
기존 조사·설계·시연·앱 검증의 범위와 사용자/AI/역할별 기여 구분을 유지하며 과거 결과를 이번에 재실행한 것으로 바꾸지 않는다.
