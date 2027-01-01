# 마음온도 취업 인수인계 v1.0

## 최신 상태 — v47 입력 테두리 수정 배포
2027-01-01T10:47:41.942488Z Sites v47 succeeded. [PR13](https://github.com/kim-chaeyeon/maeumondo-app/pull/13) 병합 기능 소스 `3cae473c4f78ae161c846ce0624c9a7dd89a8101`, 정적 배포 소스 `a3feb9b10bf18ecae1e7cf9bc2658c78215607a1`. 글 입력 굵은 focus 테두리를 제거하고 버튼·링크·체크박스 키보드초점을 유지했다.
공개 URL https://maeumondo-family-invite.smartoffer256.chatgpt.site 에서 HTTP200·진입경로·진입JS3개 바이트SHA256 로컬일치 확인(10:48:11Z). 공개 자산 검증이며 실iPhone·인증후 전체 기능 검증은 아니다. 이번 후속 문서 브랜치는 docs/input-focus-release, 미래 문서SHA는 기입하지 않는다.

Notion 마음온도 상세의 v47 반영은 완료했다. 취업팀 v47 전달은 아직 하지 않았다. 기존 전달·회신 기록과 구분한다.

갱신일2027-01-01. 부모·자녀가 같은 질문에 답하고 양쪽 완료 후 기록을 공유하는 모바일 웹. 기술 원본은 앱 README와 docs이며 팀 설정 프로젝트의 career 원본과 구분한다.

## v46까지의 기준·배포·문서 이력
- 초기 v1.0 기능 소스(이력): `fc6e4116e9f6983dcd7a4c1f4de5425cb6447e41`, PR3·5·6 병합. 현재 기능 소스는 PR9 `f5dab6773dc59c8b6fe67ef03f3e9e78dfbf3dd0`, 배포v46이다.
- 후속 문서 브랜치: `docs/release-career-handoff`. 이번 인계6문서는 기능 소스 이후 작성한 별도 문서 변경이다. 문서 PR #7은 86b35e1로 main에 병합됐다. 기능·배포 소스 fc6e411과 구분한다.
- 최신 배포: Sites v46 성공, 공개 진입JS3개 로컬일치. 정적 배포 소스·URL·확인 범위는 [DEPLOYMENT](../DEPLOYMENT.md). 인증 후 전체 흐름·v46 iPhone 재검증까지 완료한 것은 아니다.
- 원격 저장소: https://github.com/kim-chaeyeon/maeumondo-app . career 문서는 PR #7 main 병합으로 원격에 반영됐다.

## 읽기 순서
[PROJECT_STORY](PROJECT_STORY.md) → [CONTRIBUTIONS](CONTRIBUTIONS.md) → [EVIDENCE_INDEX](EVIDENCE_INDEX.md) → [DEVELOPMENT_LOG](DEVELOPMENT_LOG.md) → [OPEN_QUESTIONS](OPEN_QUESTIONS.md). 상세는 연결된 앱 원본을 읽으며 중복 사본을 원본처럼 관리하지 않는다.

## 실제 반영·전달
- [Notion 상위](https://app.notion.com/p/444c6e60376581d982c0e34a760fe6d9): 리더 insert_content 성공, 최신 작업·배포 요약 반영.
- [기존 마음온도 상세](https://app.notion.com/p/444c6e603765817fa375e2e1ba1404ff): 기존 내용 보존 후 추가 본문 insert_content 성공. 최종 작업흐름·신규 문서 링크 보강은 리더 후속 범위이며 main 병합 뒤 처리한다.
- 기존 취업 면접연습방 `01a29d51-4cb0-7cf2-b8da-841f579bc519`에 리더가 1회 전달했다. 실행 turnId `01a2d0bf-ea3e-7772-9ae6-e246c8810121`. 자료 열람·취업팀 기록 반영 회신을 요청했다.
- 준비·전달·수신 회신 완료. 2027-01-01T10:19:54Z 취업팀이 v1.0 6문서·DEPLOYMENT·RELEASE_CHECK를 읽고 자료목록/프로젝트분석/주장검증표/인수인계 기록에 반영했다는 최종 답변을 보냈다. 이는 취업팀의 열람·반영 회신이며 모델 가중치 학습 완료를 뜻하지 않는다. 회신은 문서 커밋 전 자료 기준이므로 리더가 PR #7/86b35e1 기준 추가 전달도 완료했다.

## 핵심 변화·주의
이전 자료의 focus제거·미배포·helper 미적용은 당시 이력이다. 최신 버튼·권한 보완·배포 근거로 서류를 재검토한다. 사용자 요구·iPhone 확인, 과거 영상 진술, AI 구현·실행을 구분한다. 전체 성능·보안 완성·사용자 독자작성 주장은 하지 않는다. 남은 인증 통합·전체 예외는 OPEN_QUESTIONS에 있다.

수신 요청문: 연결된6문서와 근거를 읽고 사용자 진술·AI 실행·미확인을 구분해 취업 자료에 반영해 주세요. 실제 읽은 범위·수정한 기록·남은 질문을 회신해 주세요.

## 구현 범위·시안·시연
현재 구현 범위는 [README](../../README.md), 미완성·미확인은 [OPEN_QUESTIONS](OPEN_QUESTIONS.md)를 따른다. [기존 Figma](https://www.figma.com/design/eDTD6LUKsaWrM13cK9uV5T/?node-id=16-1403)와 [Figma 검토 기록](../FIGMA_SCREEN_AUDIT.md)을 연결한다. [시연 영상](../media/maeumondo-demo.mp4)은 기존 파일이며 이번 인수인계에서 재생·시청하지 않았다. 파일 존재를 전체 동작 검증으로 해석하지 않는다.

v1.0 수신 회신은 당시 범위다. 후속 구현은 PR9/v46으로 완료됐고 v46 추가 전달도 성공했으나 그 열람 회신은 대기다.

2027-01-01 후속: 이슈 #8 탭·웹전환·reduced 로딩 구현과 제한 검증 완료, 검사 당시 커밋·배포 전이었으며 이후 PR9 병합·v46 배포 완료. 기존 취업v1.0 수신 확인과 별개이며 이번 v46 결과의 후속 전달·열람은 별도 확인. 상세는 [버튼·모션](../BUTTON_FEEDBACK.md)과 [TEST_LOG](../TEST_LOG.md). 실focus·전체modalframes·실iPhone·실Auth 검증은 남아 있다.

## v46 후속 갱신
기능 소스는 PR9 병합 `f5dab6773dc59c8b6fe67ef03f3e9e78dfbf3dd0`, 최신 웹은v46이다. 이전fc6e411/v45와 취업v1.0 회신은 당시 이력으로 보존한다. 상세 [DEPLOYMENT](../DEPLOYMENT.md). 이번 문서 브랜치는 docs/microinteraction-release이며 미래 문서SHA를 기입하지 않는다. Notion 상위·마음온도 상세에 v46/PR9 구현·검증·미확인 반영을 리더가 완료했다. 취업팀 v46 전달은 완료했고 열람·반영 회신은 대기이며 기존v1.0 수신완료와 별개다.

2027-01-01 리더 확인: Notion 상위·상세 최신v46 반영 완료. 취업팀 이번v46 전달 완료, 실제 열람·반영 회신 대기다.

v46 전달 실행: 기존 thread `01a29d51-4cb0-7cf2-b8da-841f579bc519`, turnId `01a2d0d2-cd3c-7f52-87a9-188fa4ff357b`. 리더 전송 성공을 확인했으며 수신자의 실제 열람·반영 회신은 아직 없다.


## v46 수신 확인 후속
2027-01-01T10:37:54Z 기존 취업팀 대화에서 turn `01a2d0d2-cd3c-7f52-87a9-188fa4ff357b` 완료 회신을 받았다. 취업팀은 자료 목록·프로젝트 분석·주장 검증표·인수인계에 v46 내용을 반영했다고 보고했다. 180/200ms를 속도 개선 성과로 쓰지 않으며 실물 iPhone·로그인 후 전체 흐름은 미확인으로 유지했다. 위의 회신 대기는 전달 당시 이력이며, 현재 준비·전달·수신 회신은 완료다. 배포·검증 기록은 PR #10으로 main `c22d45623d2b279e84d1b2be5631557a852daa0c`에 병합됐으며, 앱 기능 소스는 여전히 PR #9의 f5dab677이다.

## 서버 기준선 후속
이슈15에서 HTTP와 DB 실행 통계 기준선을 확보했다. 서로 같은트레이스가 아니며 원인확정/최적화/비용절감은 하지 않았다. [PERFORMANCE](../PERFORMANCE.md) 조건과 한계를 그대로 인용한다. 이 측정의 취업팀 추가 전달·열람은 미확인이다.
