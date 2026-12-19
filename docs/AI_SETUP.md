# 무료 AI 요약 연결

지난 문답 화면에서 가족 두 사람의 답변을 요약합니다. 질문과 두 답변의 글만 Cloudflare Workers AI로 보내며 이름과 사진은 보내지 않습니다. 같은 답변은 저장된 요약을 재사용하고, 답변이 수정되면 새로 생성합니다. 요약은 두 사람이 모두 답변한 문답에서만 요청할 수 있습니다.

## 연결 순서

1. Cloudflare 무료 계정을 만들고 Workers AI의 **Use REST API**에서 Account ID와 Workers AI API Token을 발급합니다. 유료 요금제는 필요하지 않습니다.
2. Supabase 프로젝트의 Edge Function secrets에 `CLOUDFLARE_ACCOUNT_ID`와 `CLOUDFLARE_API_TOKEN`을 각각 설정합니다. 토큰을 앱 환경 변수, Git, 채팅에 넣지 않습니다.
3. `202612190009_memory_ai_summaries.sql` 마이그레이션을 적용하고 `memory-summary` Edge Function을 배포합니다.
4. 서로 다른 가족 계정 두 개가 같은 질문에 답변한 뒤, 지난 문답 화면의 AI 요약을 확인합니다. 한 명만 답변했을 때는 요약을 생성하지 않습니다.

Cloudflare 무료 사용량은 하루 10,000 Neurons이며 한도를 넘으면 무료 요금제의 요청이 중지됩니다. 화면에는 요약 오류와 재시도 버튼이 표시됩니다.

## 문제 해결

- `not_configured`: Supabase 함수에 Cloudflare 계정 ID 또는 API 토큰이 설정되지 않았습니다.
- `unauthorized`/`not_found`: 로그인 상태와 가족 연결 상태, 해당 질문의 조회 권한을 확인합니다.
- `not_ready`: 두 사람이 모두 답변했는지 확인합니다.
- `provider_unavailable`: Cloudflare 토큰 권한, 모델 사용 가능 여부, 네트워크를 확인합니다.
- `free_limit_reached`: 무료 할당량이 다음 날 갱신될 때까지 기다립니다.
- `cache_failed`: `memory_ai_summaries` 마이그레이션과 Supabase 서비스 역할 키를 확인합니다.

실제 연결 검사에서 브라우저 요청의 `x-client-info` 헤더가 CORS 허용 목록에 없어 호출이 막혔습니다. 허용 헤더를 추가한 뒤 모델이 응답 본문을 비워 보내 `@cf/meta/llama-3.3-70b-instruct-fp8-fast`로 변경했습니다. 마지막으로 신규 요약 테이블의 `service_role`에 읽기·추가·수정 권한이 없어 저장이 실패해 해당 권한을 부여했습니다. 수정 후 두 답변으로 요약 생성, 데이터베이스 저장, 새로고침 후 재표시를 확인했습니다.

AI가 만든 문장은 실제 답변과 다를 수 있으므로 화면에서 원문 답변을 함께 보여줍니다.
