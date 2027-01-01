# 주장별 근거

확인일2027-01-01. 기능 기준 fc6e411, 후속 문서 커밋은 별개다. 직접 실행은 아래 기여 주체의 실행이며 사용자 독자 실행을 뜻하지 않는다.

|주장|근거 파일·URL|기준 버전|확인 방식|확인 상태|기여 주체|면접에서 말할 수 있는 범위|주의사항|
|---|---|---|---|---|---|---|---|
|단일 버튼·focus 복원|[변경 기록](../CHANGE_START_FEEDBACK.md)|PR3,fc6e411 포함|코드·테스트·브라우저|직접 실행해 확인|AI 구현·테스터|AI와 단일 탐색 피드백·초점 보완|전 화면 개선 아님|
|전환 중앙552.1→342.9ms|[6표본](../qa/transition-results.json)|수정 전/후 export|headless 각3회 표시조건 측정|직접 실행해 확인|테스터|조건을 한정한 전환 관측|전체앱/iPhone/FPS 개선 아님|
|가족경계210검사|[검사](../qa/family-boundary-results.json), [재실행](../qa/family-boundary-root-results.json)|PR6,fc6e411|PG19 WASM 합성 검사|직접 실행해 확인|개발자·리더|가족 소속 검사 보완·격리 검증|auth.uid 모사·최소schema,실Auth/Storage 미검증|
|운영 helper 적용|[운영 확인](../qa/db-postcheck.json), [익명 REST](../qa/anon-rpc-results.json)|migration20270101100549|DDL후 SELECT·익명REST|직접 실행해 확인|리더|운영 적용과 익명 거부 확인|실가족 인증 통합 미확인|
|33경로 표시|[원자료](../qa/route-inventory.json)|049bfd3 기준 빌드|비인증 각1초 관찰|직접 실행해 확인|테스터|표시·오류·넘침 점검|전체 기능·예외 통과 아님|
|iPhone4항목 정상|[검토 로그](../REVIEW_LOG.md)|v45 배포 전 공개 버전|사용자 답변|사용자 진술|사용자|진입·키보드·입력·재진입 정상 확인|v45 재검증 아님|
|부모자녀 흐름 정상|[검토 로그](../REVIEW_LOG.md)|과거 영상 제작 당시|사용자 회고 답변|사용자 진술|사용자|당시 주요 흐름 정상 진술|오늘 재검증·영상 직접 시청 아님|
|DNS 복구|[트러블슈팅](../../TROUBLESHOOTING.md)|2027-01-01 복구|상태·DNS·health·SELECT1|직접 실행해 확인|리더|비활성 프로젝트 연결 복구|전체 로그인 미확인|
|v45 배포·진입JS 일치|[배포](../DEPLOYMENT.md), [JSON](../qa/deployment-verification.json)|GitHub fc6e411/Sites60777ce|배포 상태·HTTP·3JS hash|직접 실행해 확인|리더|최신 웹 반영·진입자산 일치|전체 런타임 확인 아님|
|사용자 독자 코딩 비율|[기여](CONTRIBUTIONS.md)|현재 기록|기여 근거 검토|미확인|미확인|비율 주장하지 않음|Git 작성자만으로 추정 금지|

최신 외부 반영·전달 상태는 [HANDOFF](HANDOFF.md)를 따른다. 구현·동작·개인 기여·측정 개선은 별개 주장이다.
