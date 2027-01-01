# 2027-01-01 비기능 감사 검사 결과

로컬 기준 `281175b2d780f2b1941259a5423e2102f4ee3ffc`, Node 25.8.2/npm 11.11.1. 테스터가 테스트 소스를 먼저 읽어 API/native/fetch 주입과 외부 쓰기 부재를 확인했다.

| 검사 | 결과 | 범위·한계 |
| --- | --- | --- |
| npm run typecheck | 통과 exit 0 | 타입 검사, 런타임 전체 아님 |
| npm run test:ux | 18개 통과 | 현재 모의 화면 검사. 과거 14개 기록과 구분 |
| npm run test:buttons | 6개 통과 | 모의 애니메이션; react-test-renderer deprecated 경고 |
| node scripts/test-ai-server.mjs | 13개 통과 | 모의 서버 분기; 외부 AI·실DB 미호출 |
| node tests/media-batch.cjs | 4상황 통과 | 빈 입력/행 0호출·100장 1회·역순 매칭·부분 권한 오류 reject. 마지막은 의도된 기존 계약 검사이며 부분 표시 개선 검증 아님 |
| 공개 웹 시작/초대 입력 | 제한 범위 통과 | 1112×720/320×568, 320폭 가로 넘침 없음·빈 코드 disabled·뒤로 시작 복귀·오류/warn 콘솔 없음 |
| 공개 시작 버튼 2개 키보드 초점 | 실패 | Tab/ShiftTab 이동은 되나 outline style none·boxShadow none·테두리 0, 스크린샷 초점 단서 없음. 전체 UI로 확대하지 않음 |

공개 URL: https://maeumondo-family-invite.smartoffer256.chatgpt.site . 공개 배포와 로컬 커밋 동일성은 미확인이다. 초기 탐색 timeout 뒤 정상 화면을 확인했으며 그 시간을 성능 수치로 사용하지 않는다. viewport는 원복했다.
부모/자녀 실계정·실RLS·탈퇴 중간 실패 복구·저속망·전 화면·Core Web Vitals·네이티브·폰트 실제 일치는 미확인이다. 로그인·제출·DB 쓰기·새 export·설치 없음. 테스터 변경 파일 0, 검사 종료 git status 빈 출력.
기존 MEDIA_BENCHMARK의 848.55→391ms는 사진 2장 URL 발급 각 20회에 한정하며 이번 재측정 또는 앱 전체 50% 개선이 아니다.
