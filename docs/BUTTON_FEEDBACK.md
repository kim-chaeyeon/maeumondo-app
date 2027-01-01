# 공통 버튼 눌림 피드백

## 최신 상태 — v46 배포 완료
2027-01-01T10:34:55.864314Z Sites v46 성공. [PR #9](https://github.com/kim-chaeyeon/maeumondo-app/pull/9) squash 소스 `f5dab6773dc59c8b6fe67ef03f3e9e78dfbf3dd0`, 정적 배포 소스 `10c4cea39ced0f6e5f9c88f19c11205546feea98`. 공개 URL은 https://maeumondo-family-invite.smartoffer256.chatgpt.site .
공개 HTTP200·HTML 진입경로·진입JS3개 바이트 SHA256 로컬일치 확인. 인증 통합·실iPhone·전체modal frames·실focus 재검증을 뜻하지 않는다. 이전 ‘커밋·배포 전’은 검사 당시 이력이다. 이번 후속 문서는 `docs/microinteraction-release`에서 관리하며 미래 문서 커밋을 기능 소스와 혼동하지 않는다.

[최신 배포 검증](qa/deployment-verification.json).

## 현재 상태 — 2027-01-01
A안(약한 timing)은 시작 화면 ‘코드 입력하기’ 단일 버튼에 구현되어 Sites v45에 배포됐다. .98/70ms/120ms·overshoot 없음, 추가195ms 예약 없이 탐색한다. B spring은 미선정 대안이다. 전역 버튼 교체는 하지 않았다. 실제 배포는 [DEPLOYMENT](DEPLOYMENT.md), 제한 범위 검사와 성능 조건은 [TEST_LOG](TEST_LOG.md)를 따른다.
사용자 후속 구현 요청에 따라 `fix/microinteraction-followup`에서 탭·웹 전환·모션 축소 대응을 구현하고 제한 범위를 검증했다. 현재 배포 상태와 상세 검증 범위는 아래 후속 기록 및 DEPLOYMENT.md를 따른다.

## 기존 공통 버튼 동작 이력
버튼 클릭과 동시에 화면이 전환되어 입력이 전달됐는지 느끼기 어려웠다. 모든 앱 Pressable을 공통 BouncePressable로 연결하고 기존 색상·크기·레이아웃은 유지했다.

- 누르는 동안 96%로 축소한다.
- 손을 떼면 102.5%까지 살짝 커졌다가 원래 크기로 돌아온다. 빠른 클릭에도 195ms의 피드백을 보여준 뒤 기존 동작을 실행한다.
- 애니메이션 중 연속 입력은 한 번만 실행한다. 취소된 터치, 비활성화, 컴포넌트 제거 후에는 예약 동작을 실행하지 않는다.
- 기기의 동작 줄이기 설정에서는 애니메이션과 대기 없이 동작한다.
- 웹의 사진 선택·음성·텍스트 포커스·카카오 공유·복사는 브라우저 사용자 활성화를 유지하도록 동작을 즉시 실행하면서 눌림 효과를 표시한다.
- 모달 바깥 닫기 영역에는 확대 효과를 적용하지 않는다. 네이티브 스위치는 기본 피드백을 유지한다.

## 구현
`src/components/BouncePressable.tsx`에서 Reanimated와 Worklets로 transform만 변경한다. 애니메이션 완료 콜백이 기존 onPress를 실행하며, 레이아웃이나 홈 데이터 재조회는 추가하지 않는다. DB 변경은 없다.

## 검증
- `npm run test:buttons`: 실제 컴포넌트의 동작을 모의 애니메이션으로 검사하는 6개 테스트. 완료 후 실행, 중복 입력, 취소, 화면 제거, 비활성화, 동작 줄이기, 웹 즉시 실행을 포함한다.
- `npm run test:ux`: 기존 상태 회귀 테스트 14개.
- Chrome 로컬 프로덕션 빌드에서 시작 화면 → 초대 코드 입력, Enter 키 뒤로가기, 빈 코드 확인 버튼 비활성화를 확인했다. 해당 흐름의 콘솔 오류는 없었다.
- 모든 로그인 화면 및 실제 iOS/Android 기기의 체감까지 수동 검증한 것은 아니다. 배포 여부는 별도 배포 기록을 확인한다.


## 2027-01-01 과거 마이크로인터랙션 비교 이력 — 당시 승인 전
비교 당시 공통 피드백은 물리 spring이 아니라 timing 45+85+65ms, .96→1.025→1이다. 일반 동작의195ms 예약은 기존 의도된 계약이며 병목으로 실측된 값이 아니다. 기존 취소·잠금·disabled·unmount·웹 사용자 활성화 예외·모션 축소를 보존할 설계가 필요하다.

| 후보 | 기대 효과·비용 추정 | 임시 명세·범위 |
| --- | --- | --- |
| A 약한 timing | 짧고 예측 가능한 입력 피드백, 부담 낮음~중간 추정 | 단일 비파괴 탐색 버튼 .98, 누름70ms/복귀120ms, cubic(.23,1,.32,1), overshoot 없음 |
| B 감쇠 강한 spring | 부드러운 복귀, 성능/체감 우위 미측정 | 같은 버튼, 확대 최대1.00 비교안. 설치 버전 확인 후 물리 파라미터 확정, duration 방식과 혼합 금지 |
| 탭 표시자 | 선택 이동 이해, 부담 중간 추정 | 180ms translateX 후보, 선택 의미 즉시 반영·추가 fetch/재마운트 금지. 조건부 후속 |
| 화면 전환 | 공간 관계, 라우터/모달 영향 큼 | opacity+8px/200ms 후보, 뒤로·포커스 복귀 보존. 후순위 |
| 로딩 | 기존 효과 유지·비용 검증 | 1400ms 반복·200ms 표시 지연·3초 안내 기존값, 가짜 진행률/강제 최소대기 금지 |

비교안을 작성한 당시 A/B는 모두 미구현·미측정이었다. 이후 A안은 위 현재 상태와 같이 단일 버튼에 구현·배포됐고 B안은 미선정 대안으로 남았다. 이 표의 숫자는 당시 디자인 목표다. 실행 시점 분리는 후보이며 기존 잠금·취소 계약 확인과 별도 승인 후 결정한다. 즉시 실행 후 취소는 실행 전 예약 취소와 같지 않으므로 기능 보존을 무조건 보장하지 않는다. 195ms는 코드의 예약 합계이며 실측 입력 지연이 아니다. 모든 버튼 전역 교체는 제외한다. reduced motion에서는 scale/translate/반복 shimmer를 생략하고 색·정적 선택·문구로 상태를 전달한다. 포커스·요청 잠금은 모션과 독립적으로 유지한다.
디자이너·개발자 공식 확인일2027-01-01: [withSpring](https://docs.swmansion.com/react-native-reanimated/docs/animations/withSpring/), [Reanimated 접근성](https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/), [RN Animated](https://reactnative.dev/docs/animated), [WCAG 상호작용 모션](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html). 마지막 기준은 AAA이며 일괄 법적 의무로 표현하지 않는다. 웹 실행을 네이티브 UI 스레드와 동일시하지 않는다.
Hallmark/Unslop의 의미 있는 작은 움직임을 참고했고 Hairline·Astryx/StyleX 추가 도입은 필요 근거가 없다. 기존 의존성 Reanimated4.7.1/Worklets0.13.3 등 재사용 후보이며 설치 없음. Figma 기존1.2초 실패 시연은 성능 목표와 무관하다. 측정 원본은 [TEST_LOG](TEST_LOG.md), 승인 범위는 [PRD](PRD.md)를 따른다.


## 허가된 단일 탐색 파일럿 — 최초 구현·검증 이력
최신 사용자 코드 수정·선택 위임에 따라 ‘코드 입력하기’ 하나에 timing .98/70ms/120ms/cubic(.23,1,.32,1), overshoot 없는 안을 선택했다. 추가195ms 예약 없이 탐색하므로 기존 실행 전 취소 구간의 변경을 명시한다. 다른 버튼 계약은 유지하며 실제 보호 동작과 focus-visible 3px/offset0 결과는 [이번 변경 기록](CHANGE_START_FEEDBACK.md)으로 확인한다. 명세 수치는 실측 성능이 아니다.

후속 확정(2027-01-01): subtle 단일 적용·focus-visible 복원 구현, typecheck·버튼11·UX18·AI13mock·미디어4상황 통과. 최신 로컬 production에서 시작2버튼 Tab focus3px와 코드 입력 Return 이동·빈 확인 disabled를 실제 확인했다. Space/전 화면/네이티브/로딩/FPS는 미확인. 웹산출물+440B, JS+440B, gzip추정742,663→742,752B(+89). 상세 환경·방법·취소/reduced motion 한계는 [독립 변경 기록](CHANGE_START_FEEDBACK.md)에 있다. 과거 A/B미구현·코드0·허가대기는 이전 조사 시점이며 이번 제한 범위 개발 허가와 결과를 대체하지 않는다. 배포·전체 출시 승인은 아니다.


## 후속 탭·웹 전환·로딩 구현 — 커밋·배포 전
이슈 #8, fix/microinteraction-followup, 시작 HEAD86b35e. A 단일버튼은 기존 구현·v45 배포 완료이며 B spring은 A와 중복 적용하지 않은 **미선정 대안**이다. 이번 추가 구현은 v45에는 없었고 v46에 반영됐다.
- BottomNav: 확정 active 기준 pill translateX180ms. root UI history의 남은 window만 사용하며 늦은 exam footer mount는 최종위치 즉시 표시한다. 모든 탭 슬라이딩 보장은 아니다. 웹 aria-selected 명시로 선택 의미를 동기화했다.
- 일반 웹 경로 전환: 하단바를 포함한 root Stack 전체 opacity+8px/200ms, 최초·동일경로 제외. 모달3개 진입/복귀는 중복전환 제외. key/데이터 재생성은 추가하지 않았다.
- reduced motion: LoadingView 중립 정적 logo와 문구, 설정 초기확인 전도 정적. 일반 전환 생략·모달none. 기존 Skeleton은 유지하되 live설정 이후 늦은 초기값이 shimmer를 재활성화하지 않도록 race 방어를 보완했다.
수정5소스는 MotionProvider/BottomNav/LoadingView/ContentSkeleton/_layout. 새 의존성·DB변경 없음. 실측 및 미확인은 [TEST_LOG](TEST_LOG.md)의 이번 추가절을 따른다.
