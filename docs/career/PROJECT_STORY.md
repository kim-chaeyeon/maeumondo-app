# 마음온도 설명
부모와 자녀가 하루 질문에 답하며 대화를 시작하고 사진·추억으로 남기는 모바일 웹이다. 카카오 로그인→역할·가족 연결→답변→양쪽 완료 공개→추억·시험 흐름을 갖는다. Expo/React Native/TypeScript 화면에서 Supabase Auth·DB/RPC·Storage, 서버 함수를 통해 Cloudflare AI에 연결한다. RPC는 서버 함수 호출, RLS는 행별 접근 제한이다.
전체 기능 원본은 [README](../../README.md), 구조·무료 운영 조건은 [ARCHITECTURE](../ARCHITECTURE.md), 요구사항은 [PRD](../PRD.md). 최초 기술 선택 동기와 사용자 효과는 추정하지 않는다. 웹 제공과 네이티브 스토어 출시를 구분한다.
최근 개선은 시작 버튼 피드백·키보드 초점, 가족 완료 helper의 내부 소속 확인, DB 휴면 복구다. 상세 검증·한계는 [RELEASE_CHECK](../RELEASE_CHECK.md), [TEST_LOG](../TEST_LOG.md), [연결 장애](../../TROUBLESHOOTING.md).

최신 배포 근거: [DEPLOYMENT](../DEPLOYMENT.md). 기존 수동 확인을 새 배포 재검증으로 확대하지 않는다.

외부 반영·전달의 최신 상태는 [HANDOFF](HANDOFF.md)의 실제 반영·전달 절을 따른다. 기능 기준 fc6e411과 후속 인계 문서 커밋은 별개다.
