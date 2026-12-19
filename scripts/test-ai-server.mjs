import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { runInNewContext } from 'node:vm';
import { webcrypto } from 'node:crypto';
import ts from 'typescript';

// 실제 토큰이나 가족 데이터를 쓰지 않고 배포 함수의 권한·실패 분기를 검사한다.
const source = readFileSync(new URL('../supabase/functions/memory-summary/index.ts', import.meta.url), 'utf8').replace(/^import .*;\n/, '');
const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
const id = '11111111-1111-4111-8111-111111111111';
async function call(body, options = {}) {
  let handler, providerCalls = 0, saved = 0, payload;
  const rows = options.answers ?? [{ id: '1', author_id: 'a', content: '같이 대만 여행' }, { id: '2', author_id: 'b', content: '함께 식사' }];
  const db = {
    auth: { getUser: async () => ({ data: { user: options.unauthorized ? null : { id: 'a' } } }) },
    rpc: async () => ({ data: options.quiz ?? null }),
    from(table) {
      const q = {
        select() { return q; }, eq() { return q; },
        async maybeSingle() { return { data: table === 'daily_questions' ? (options.foreign ? null : { id, family_id: 'family', prompt: '어떤 추억인가요?' }) : null }; },
        then(resolve) { return Promise.resolve({ data: rows }).then(resolve); },
        async upsert() { saved++; return { error: options.cacheFailed ? {} : null }; },
      }; return q;
    },
  };
  runInNewContext(code, {
    Deno: { env: { get: () => 'test-only' }, serve: fn => { handler = fn; } },
    createClient: () => db, Response, TextEncoder, crypto: webcrypto, AbortSignal,
    fetch: async (_url, init) => { providerCalls++; payload = JSON.parse(init.body); if (options.timeout) throw new Error('timeout'); return new Response(JSON.stringify({ result: { response: options.empty ? '' : '함께한 추억을 나눴어요.' } }), { status: options.providerStatus ?? 200 }); },
  });
  const response = await handler(new Request('https://test.invalid', { method: 'POST', headers: options.noToken ? {} : { Authorization: 'Bearer test-only', 'Content-Type': 'application/json' }, body: JSON.stringify(body) }));
  return { status: response.status, body: await response.json(), providerCalls, saved, payload };
}
let cases = 0;
async function check(name, fn) { await fn(); console.log('통과:', name); cases++; }
await check('로그인 없는 요청 차단', async () => { const r = await call({ questionId: id }, { noToken: true }); assert.equal(r.status, 401); assert.equal(r.providerCalls, 0); });
await check('유효하지 않은 세션 차단', async () => { const r = await call({ questionId: id }, { unauthorized: true }); assert.equal(r.status, 401); assert.equal(r.providerCalls, 0); });
await check('다른 가족 질문은 AI에 보내지 않음', async () => { const r = await call({ questionId: id }, { foreign: true }); assert.equal(r.status, 404); assert.equal(r.providerCalls, 0); });
await check('한 사람만 답변하면 통역 차단', async () => { const r = await call({ task: 'interpret', questionId: id }, { answers: [{ id: '1', author_id: 'a', content: '답변' }] }); assert.equal(r.status, 403); assert.equal(r.providerCalls, 0); });
await check('미완료 시험 총평 차단', async () => { const r = await call({ task: 'quiz-review', challengeId: id }); assert.equal(r.status, 403); assert.equal(r.providerCalls, 0); });
await check('힌트 500자 초과 차단', async () => { const r = await call({ task: 'hint', questionId: id, tone: 'plain', draft: '가'.repeat(501) }); assert.equal(r.status, 400); assert.equal(r.providerCalls, 0); });
await check('세 말투와 초안 전달, 힌트 서버 저장 없음', async () => { for (const tone of ['emotional', 'playful', 'plain']) { const r = await call({ task: 'hint', questionId: id, tone, draft: '같이 대만 간거' }); assert.equal(r.status, 200); assert.equal(r.saved, 0); assert.ok(r.payload.messages[0].content.includes('같이 대만 간거')); assert.ok(r.payload.messages[0].content.includes('지금 초안이 있습니다')); } });
await check('빈 초안은 예시 빈칸으로 안내', async () => { const r = await call({ task: 'hint', questionId: id, tone: 'plain', draft: '' }); assert.equal(r.status, 200); assert.ok(r.payload.messages[0].content.includes('지금 초안이 없습니다')); });
await check('무료 한도 초과시 저장하지 않음', async () => { const r = await call({ questionId: id }, { providerStatus: 429 }); assert.equal(r.body.error, 'free_limit_reached'); assert.equal(r.saved, 0); });
await check('시간 초과·빈 응답은 실패로 처리', async () => { for (const options of [{ timeout: true }, { empty: true }]) { const r = await call({ questionId: id }, options); assert.equal(r.status, 503); assert.equal(r.saved, 0); } });
await check('정상 통역 저장', async () => { const r = await call({ task: 'interpret', questionId: id }); assert.equal(r.status, 200); assert.equal(r.saved, 1); });
await check('완료 시험 6문항 총평 저장', async () => { const r = await call({ task: 'quiz-review', challengeId: id }, { quiz: { family_id: 'family', rounds: Array.from({ length: 6 }, () => ({ question: '추억?', answer: '산책', correct: true })) } }); assert.equal(r.status, 200); assert.equal(r.saved, 1); assert.ok(!r.payload.messages[0].content.includes('family_id')); });
await check('저장 실패를 성공으로 표시하지 않음', async () => { const r = await call({ questionId: id }, { cacheFailed: true }); assert.equal(r.body.error, 'cache_failed'); });
console.log(`${cases}개 검사 완료`);
