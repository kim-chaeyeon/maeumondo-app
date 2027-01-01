# 성능·산출물 크기 기록

|항목|변경 전|변경 후|측정 방법·환경|날짜·판정|
|---|---|---|---|---|
|웹 raw JS|2,939,639B|2,943,083B(+3,444)|v45 정적출력과 micro후속 Expo export의 JS파일 byte합|2027-01-01, 증가 관측·최적화 효과 아님|
|웹 gzip 추정|742,752B|744,042B(+1,290)|각 JS gzip 압축 합계|2027-01-01, 실제 HTTP전송량 아님|
|FPS·부드러움|이번 조건 미측정|미측정|실iPhone/프레임 trace 미확보|효과 주장 불가|

후속 export는 측정 당시 prepare-web 전이며 배포용84파일 중83파일SHA동일·index.html메타 차이 확인. 새 라이브러리·DB 변경은 없다. 프레임 중간opacity/translate 관측과FPS/체감개선은 별개다. 상세 환경·예외·회차는 [TEST_LOG](TEST_LOG.md), 과거 사진URL 측정은 [MEDIA_BENCHMARK](MEDIA_BENCHMARK.md), 배포는 [DEPLOYMENT](DEPLOYMENT.md).
