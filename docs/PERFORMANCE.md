# 성능·산출물 크기 기록

|항목|변경 전|변경 후|측정 방법·환경|날짜·판정|
|---|---|---|---|---|
|웹 raw JS|2,939,639B|2,943,083B(+3,444)|v45 정적출력과 micro후속 Expo export의 JS파일 byte합|2027-01-01, 증가 관측·최적화 효과 아님|
|웹 gzip 추정|742,752B|744,042B(+1,290)|각 JS gzip 압축 합계|2027-01-01, 실제 HTTP전송량 아님|
|FPS·부드러움|이번 조건 미측정|미측정|실iPhone/프레임 trace 미확보|효과 주장 불가|

후속 export는 측정 당시 prepare-web 전이며 배포용84파일 중83파일SHA동일·index.html메타 차이 확인. 새 라이브러리·DB 변경은 없다. 프레임 중간opacity/translate 관측과FPS/체감개선은 별개다. 상세 환경·예외·회차는 [TEST_LOG](TEST_LOG.md), 과거 사진URL 측정은 [MEDIA_BENCHMARK](MEDIA_BENCHMARK.md), 배포는 [DEPLOYMENT](DEPLOYMENT.md).


## 서버 응답 기준선 — 2027-01-01, 이슈15
perf/server-response-baseline. 최적화 전 기준선이며 이번 코드·DB 구조 변경과 비용절감 전후 측정은 없다.

|항목|표본·조건|관측값 ms|판정|
|---|---|---|---|
|HTTP 새 연결 total|curl8.7.1/Darwin24.6.0,예열1 제외 순차10|중앙1143.241,최소353.482,최대1209.975|기준선|
|HTTP 새 연결 TTFB|같은10표본|중앙1143.097|순수 서버시간 아님|
|HTTP 연결재사용 total|Node26.15 HTTPS Agent keepAlive/maxSockets1,예열1 제외10|중앙1130.267,최소313.810,최대1189.861|별도 조건,최적화 전후 아님|
|health 연결재사용 total|같은 Agent,예열1 제외5|중앙1127.016,최소293.628,최대1162.495|별도 대상 비교|
|DB get_my_family 실행 통계|누적70호출|평균4.677,최대122.129|과거 집계,동일HTTP추적 아님|
|DB exam_state 실행 통계|누적5호출|평균19.069,최대52.327|과거 집계|
|EXPLAIN Execution Time|postgres 진단역할 invalid 조기반환,예열제외5|중앙1.184,예열32.458 별도|실계정·정상초대조회 대표 아님|

HTTP는 정규화 후12자리미달의 합성 invalid 입력을 사용해 사용자행 조회 전에 반환한다. fresh11회·재사용17회 모두HTTP200. 재사용은 첫preview만 새소켓,이후16회 같은소켓이며 health예열도 재사용이다. 새연결 예열1243.837ms와 재사용 첫예열2068.253ms는 각 통계에서 제외했다. 캐시warm 보장은 없다.
TTFB는 요청 시작부터 첫바이트까지 누적시간이다. curl의 connect/appconnect도 누적 마일스톤이며 TCP/TLS 구간은 차이로 계산한다. 새연결 DNS중앙3.075·TCP15.912·TLS22.167ms. 네트워크·게이트웨이·서비스대기가 섞여 있어 서버 내부 시간으로 부르지 않는다. keepAlive는 실제 브라우저 재사용과 같은 조건이 아니며 클라이언트·시점도 달라 개선율을 계산하지 않는다.
DB통계는 PostgreSQL17.12 pg_stat_statements의 실행시간 집계로 reset2027-01-01 09:24:04.834654UTC 이후 누적이며 수집 종료시각은 정밀 기록하지 않았다. Planning Time은 실행계획 수립, Execution Time은 실행계획 수행 관련 시간으로 HTTP왕복과 다르다. EXPLAIN ANALYZE 자체 계측부담도 있으며 이번은 postgres의 합성 조기반환이다. HTTP와DB가 동일 요청 트레이스가 아니므로 빼서 네트워크 원인을 확정하지 않는다.
약0.3~1.2초 편차가 재사용·health에도 남았다. 새TLS만으로 전체 지연을 설명할 수 없지만 DB/네트워크/프록시/게이트웨이 중 원인은 확정하지 못했다. DB병목 입증 못해 인덱스·캐시·쿼리를 변경하지 않았다. 성능목표 미합의로 통과/실패 판정도 하지 않는다.
원자료: [fresh](qa/server-response-baseline.json), [keepAlive](qa/server-response-keepalive.json), [DB](qa/server-db-results.json). 공개키 외 비밀값·URL·계정·응답본문·SQL인자 없음 확인. DB queryid는 집계 식별자이며 사용자ID가 아니다. 운영사용자행 읽기쓰기0·새계정0·유료서비스호출0. 테스터HTTP·리더DB 실행, 비평가Python 재계산 일치/상0중0, 문서관리자는 보고·JSON을 읽고 통합했다.
공식출처 확인일2027-01-01(담당 조사): [curl -w](https://curl.se/docs/manpage.html#-w), [PostgreSQL17 EXPLAIN](https://www.postgresql.org/docs/17/using-explain.html), [pg_stat_statements](https://www.postgresql.org/docs/17/pgstatstatements.html).
