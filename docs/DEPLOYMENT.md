# 웹 배포 기록

## 최신 상태 — v46 배포 완료
2027-01-01T10:34:55.864314Z Sites v46 성공. [PR #9](https://github.com/kim-chaeyeon/maeumondo-app/pull/9) squash 소스 `f5dab6773dc59c8b6fe67ef03f3e9e78dfbf3dd0`, 정적 배포 소스 `10c4cea39ced0f6e5f9c88f19c11205546feea98`. 공개 URL은 https://maeumondo-family-invite.smartoffer256.chatgpt.site .
공개 HTTP200·HTML 진입경로·진입JS3개 바이트 SHA256 로컬일치 확인. 인증 통합·실iPhone·전체modal frames·실focus 재검증을 뜻하지 않는다. 이전 ‘커밋·배포 전’은 검사 당시 이력이다. 이번 후속 문서는 `docs/microinteraction-release`에서 관리하며 미래 문서 커밋을 기능 소스와 혼동하지 않는다.

[최신 배포 검증](qa/deployment-verification.json).

## 이전 웹 배포 — v45
리더가 Sites v45를 2027-01-01T10:13:56Z에 succeeded로 확인했다. URL: https://maeumondo-family-invite.smartoffer256.chatgpt.site . GitHub 소스 `fc6e4116e9f6983dcd7a4c1f4de5425cb6447e41`, Sites 전용 정적 소스 `60777ce3ff01d720e1fe659a88a7d8a853a1f820`.
`npm run export:web` 통과83파일. 직전 검증 빌드와 index.html의 prepare-web 아이콘/theme 태그만 다르고 나머지82파일 동일. 공개 HTTP200, HTML script경로와 진입JS3개의 SHA256이 로컬과 일치했다. 전체 런타임·인증 흐름을 재검증했다는 뜻은 아니다. 이전 공개 빌드 불일치는 배포 전 이력이다. 사용자 iPhone4항목 확인은 이번 배포 전 공개 버전에서 수행됐으며 v45 재검증으로 바꾸지 않는다.

Sites version ID: `appgprj_6b247e67ee248191a5231fb905fb993b~appgver_1064b689cd8481919eda1245fd4e6120`. deployment ID: `appgdep_6b377c5a1b308191ab749c6b478a2ba4`. v45 당시 검증 JSON은 Git 이력에 보존(현재 파일은 v46). 최신 배포를 리더가 수행했으며 문서 관리자는 전달 근거·JSON을 읽고 통합했다. 계정 생성0, 신규 인증 통합 미확인은 유지한다.

### v46 산출물·배포 식별
배포 ID `appgdep_6b3781403ae081919b49d87eeb40e178`. npm run export:web 성공,84파일 중 테스트산출물과83개 SHA동일·index.html만 prepare-web메타 차이. 검증시각2027-01-01T10:35:19.850687+00:00. 전체런타임 검사 아님.
