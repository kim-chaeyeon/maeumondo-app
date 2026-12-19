// 실제 getAnswerMedia를 가짜 Storage 응답으로 실행: 순서·빈 목록·부분 실패 검증.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
let rows = [], calls = 0, failure = false;
const client = {
  from: () => ({ select: () => ({ in: async () => ({ data: rows, error: null }) }) }),
  storage: { from: () => ({ createSignedUrls: async paths => {
    calls++;
    return { data: paths.map(path => ({ path, signedUrl: `signed:${path}`, error: failure ? 'denied' : null })).reverse(), error: null };
  } }) },
};
const moduleObject = { exports: {} };
const code = ts.transpileModule(fs.readFileSync('src/lib/questions.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
vm.runInNewContext(code, { exports: moduleObject.exports, require: name => name === '@/lib/auth' ? { client } : name === 'react-native' ? { Platform: { OS: 'web' } } : {} });
(async () => {
  const read = moduleObject.exports.getAnswerMedia;
  assert.equal((await read([])).length, 0);
  assert.equal(calls, 0);
  assert.equal((await read(['answer'])).length, 0);
  assert.equal(calls, 0);
  rows = Array.from({length: 100}, (_, i) => ({ id: String(i), storage_path: `family/${i}` }));
  const result = await read(['answer']);
  assert.equal(calls, 1);
  result.forEach((row, i) => assert.equal(row.url, `signed:family/${i}`));
  failure = true;
  await assert.rejects(read(['answer']), /첨부 사진/);
  console.log('PASS: 빈 목록 0회, 사진 100장 1회, 응답 역순 매칭, 부분 권한 오류 처리');
})();
