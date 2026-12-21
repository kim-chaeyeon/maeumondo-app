// 실제 화면/훅을 렌더링하고 API·네이티브 표면만 대체하는 회귀 테스트.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const {create, act} = require('react-test-renderer');
global.IS_REACT_ACT_ENVIRONMENT = true;
const Focus = React.createContext(true);
let calls = [], params = {}, mocks = {}, cache;
const nav = {canGoBack:()=>true,back:()=>calls.push('back'),replace:p=>calls.push(p),push:p=>calls.push(p),dismissTo:p=>calls.push(p)};
function useFocusEffect(fn) { const focused = React.useContext(Focus); React.useEffect(()=>focused ? fn() : undefined,[fn,focused]); }
const native = new Proxy({AppState:{currentState:'active',addEventListener:()=>({remove(){}})},StyleSheet:{create:x=>x,absoluteFill:{}},Platform:{OS:'web'},useWindowDimensions:()=>({height:852,width:393})},{get:(o,k)=>k in o?o[k]:String(k)});
function load(file) {
 const filename=path.resolve(file);
 if(cache[filename])return cache[filename].exports;
 const mod={exports:{}};cache[filename]=mod;
 const code=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const req=name=>{
  if(name in mocks)return mocks[name];
  if(name==='react'||name==='react/jsx-runtime')return require(name);
  if(name==='react-native')return native;
  if(name==='@/components/BouncePressable')return {Pressable:'Pressable'};
  if(name==='expo-router')return {router:nav,useFocusEffect,useLocalSearchParams:()=>params};
  if(name==='react-native-safe-area-context')return {SafeAreaView:'SafeAreaView',useSafeAreaInsets:()=>({bottom:0})};
  if(name.endsWith('.png'))return 1;
  if(name==='expo-image-picker')return {};
  if(name==='@/components/FontSize')return {AppText:'Text',AppTextInput:'TextInput'};
  if(name.startsWith('@/components/')&&!name.endsWith('/PhotoImage'))return new Proxy({}, {get:(_,k)=>String(k)});
  if(name.startsWith('@/'))return load('src/'+name.slice(2)+ (fs.existsSync('src/'+name.slice(2)+'.tsx')?'.tsx':'.ts'));
  throw Error('Unmocked '+name);
 };
 new Function('require','module','exports','__DEV__',code)(req,mod,mod.exports,true);return mod.exports;
}
function reset(){calls=[];params={};mocks={};cache={};}
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
async function mount(Component){let tree;await act(async()=>{tree=create(React.createElement(Focus.Provider,{value:true},React.createElement(Component)));});return {tree,focus:async value=>act(async()=>tree.update(React.createElement(Focus.Provider,{value},React.createElement(Component)))),close:async()=>act(async()=>tree.unmount())};}
let passed=0;
async function test(name,fn){reset();await fn();passed++;console.log('PASS '+name);}
(async()=>{
 await test('중복 요청 차단 · blur 전 응답 무시 · 재진입 최신 응답 유지',async()=>{
  const jobs=[],results=[];let run;
  const {useFocusedTask}=load('src/hooks/useFocusedTask.ts');
  const task=async current=>{const d=deferred();jobs.push(d);const v=await d.promise;if(current())results.push(v);};
  function Screen(){run=useFocusedTask(task);return null;}
  const h=await mount(Screen);await act(async()=>run());assert.equal(jobs.length,1);
  await h.focus(false);await h.focus(true);assert.equal(jobs.length,2);
  await act(async()=>jobs[0].resolve('old'));assert.deepEqual(results,[]);
  await act(async()=>jobs[1].resolve('new'));assert.deepEqual(results,['new']);await h.close();
 });
 await test('모달 닫기는 기존 홈으로 back · 직접 접근은 home fallback',async()=>{
  const {closeOverlay}=load('src/lib/navigation.ts');closeOverlay();assert.deepEqual(calls,['back']);nav.canGoBack=()=>false;closeOverlay();assert.equal(calls[1],'/home');nav.canGoBack=()=>true;
 });
 for(const role of ['parent','child'])await test(role+' 답변 편집 · 빈 임시저장 · 화면 복귀 보존',async()=>{
  let reads=0;
  mocks['@/lib/auth']={client:{auth:{getUser:async()=>({data:{user:{id:role}}})}}};
  mocks['@/lib/questions']={getTodayQuestion:async()=>{reads++;return {id:'q',prompt:'오늘은?',date:'2026-12-20'};},getVisibleAnswers:async()=>[{author_id:role,content:'서버 답변'}],getAnswerDraft:async()=>''};
  const h=await mount(load('src/app/answer.tsx').default);
  const input=()=>h.tree.root.findAllByType('TextInput').find(x=>x.props.multiline);
  assert.equal(input().props.value,'');await act(async()=>input().props.onChangeText('작성 중인 새 답변'));
  await h.focus(false);await h.focus(true);assert.equal(input().props.value,'작성 중인 새 답변');assert.equal(reads,1);await h.close();
 });
 await test('티켓 안내는 홈을 중복 생성하지 않고 닫은 뒤 늦은 응답으로 이동하지 않음',async()=>{
  const d=deferred();mocks['@/lib/family']={getMyFamily:async()=>({status:'connected'})};mocks['@/lib/exam']={getExamState:()=>d.promise};
  const h=await mount(load('src/app/exam-ticket-preview.tsx').default);await h.close();await act(async()=>d.resolve({status:'completed'}));assert.deepEqual(calls,[]);
 });
 await test('알림 실패에도 닫기 제공 · 닫은 뒤 읽음 응답으로 이동하지 않음',async()=>{
  const d=deferred();mocks['@/lib/family']={getMyFamily:async()=>null};mocks['@/lib/notifications']={getNotifications:async()=>{throw Error('offline');}};
  let h=await mount(load('src/app/notifications.tsx').default);
  const button=h.tree.root.findAllByType('Pressable').find(x=>x.findAllByType('Text').some(t=>t.props.children==='닫기'));
  assert.ok(button);await act(async()=>button.props.onPress());assert.deepEqual(calls,['back']);await h.close();
  reset();mocks['@/lib/family']={getMyFamily:async()=>null};mocks['@/lib/notifications']={getNotifications:async()=>[{id:'n',kind:'answer',created_at:new Date().toISOString()}],readNotifications:async()=>{},readNotification:()=>d.promise};
  h=await mount(load('src/app/notifications.tsx').default);
  const open=h.tree.root.findAllByType('Pressable').find(x=>x.findAllByType('Text').some(t=>t.props.children==='질문 보기  ›'));
  await act(async()=>{open.props.onPress();});await h.focus(false);await act(async()=>d.resolve());assert.deepEqual(calls,[]);await h.close();
 });
 await test('동일 사진 URL 갱신 시 로딩/이미지 재생성 없음 · 다른 사진은 새 로딩',async()=>{
  mocks['@/lib/auth']={client:null};const {PhotoImage}=load('src/components/PhotoImage.tsx');let uri='old',storagePath='a';
  function Screen(){return React.createElement(PhotoImage,{uri,storagePath,style:{}});}
  const h=await mount(Screen);await act(async()=>h.tree.root.findByType('Image').props.onLoad());
  uri='new';await h.focus(true);assert.equal(h.tree.root.findAllByType('ContentSkeleton').length,0);assert.equal(h.tree.root.findByType('Image').props.source.uri,'old');
  storagePath='b';await h.focus(true);assert.equal(h.tree.root.findAllByType('ContentSkeleton').length,1);await h.close();
 });
 await test('다음 시험 조회 실패 시 정답 해설 유지 · 성공 후 다음 라운드 전환',async()=>{
  let fail=false,round=1;const exam={status:'playing',id:'e',round:1,prompt:'질문',options:['a','b','c','d']};
  mocks['@/lib/family']={getMyFamily:async()=>({status:'connected',role:'child',partner_role:'parent'})};
  mocks['@/lib/exam']={getExamState:async()=>{if(fail)throw Error('offline');return {...exam,round};},examError:e=>e.message,submitRound:async()=>({round:1,correct:true,prompt:'질문',correct_option:'a',actual_answer:'a'})};
  const h=await mount(load('src/app/exam.tsx').default);
  const option=h.tree.root.findAllByType('Pressable').find(x=>x.props.accessibilityRole==='radio');
  await act(async()=>option.props.onPress());
  let btn=()=>h.tree.root.findAllByType('Pressable').find(x=>x.findAllByType('Text').some(t=>typeof t.props.children==='string'&&/답안 제출하기|라운드 시작하기/.test(t.props.children)));
  await act(async()=>btn().props.onPress());assert.ok(JSON.stringify(h.tree.toJSON()).includes('정답이에요'));
  await h.focus(false);await h.focus(true);assert.ok(JSON.stringify(h.tree.toJSON()).includes('정답이에요'));
  fail=true;await act(async()=>btn().props.onPress());assert.ok(JSON.stringify(h.tree.toJSON()).includes('정답이에요'));
  fail=false;round=2;await act(async()=>btn().props.onPress());assert.ok(!JSON.stringify(h.tree.toJSON()).includes('정답이에요'));await h.close();
 });
 await test('시험 시간 초과 실패는 자동 1회만 전송 · 화면 이탈 시 타이머 정리',async()=>{
  const original=setInterval,clearOriginal=clearInterval;const timers=new Map();let n=0,sends=0;
  global.setInterval=(fn)=>{timers.set(++n,fn);return n;};global.clearInterval=id=>timers.delete(id);
  try{
   mocks['@/lib/family']={getMyFamily:async()=>({status:'connected',role:'parent',partner_role:'child'})};
   mocks['@/lib/exam']={getExamState:async()=>({status:'playing',id:'e',round:1,deadline:'2000-01-01',prompt:'질문',options:['a','b']}),examError:e=>e.message,submitRound:async()=>{sends++;throw Error('offline');}};
   const h=await mount(load('src/app/exam.tsx').default);assert.equal(sends,1);
   await act(async()=>{for(const fn of timers.values()){fn();fn();fn();}});assert.equal(sends,1);
   assert.ok(JSON.stringify(h.tree.toJSON()).includes('시간 초과 답안 다시 전송하기'));
   await h.focus(false);assert.equal(timers.size,0);await h.close();
  }finally{global.setInterval=original;global.clearInterval=clearOriginal;}
 });
 await test('추억 필터 예상 개수와 검색 적용 목록 일치',async()=>{
  mocks['@/lib/auth']={client:null};
  mocks['@/lib/family']={getMyFamily:async()=>({family_id:'f'})};
  mocks['@/lib/memories']={getMemories:async()=>[{id:'a',date:'2026-12-20',prompt:'가족 여행',answers:[],photos:[],reactions:[]},{id:'b',date:'2026-12-19',prompt:'가족 음식',answers:[],photos:[],reactions:[]}]};
  const h=await mount(load('src/app/memories.tsx').default);
  const input=h.tree.root.findByType('TextInput');await act(async()=>input.props.onChangeText('여행'));await act(async()=>h.tree.root.findByType('TextInput').props.onSubmitEditing());
  assert.equal(h.tree.root.findByType('FlatList').props.data.length,1);
  const text=h.tree.root.findAllByType('Text').find(x=>Array.isArray(x.props.children)&&x.props.children[0]==='문답 '&&x.props.children.at(-1)==='개 보기');assert.equal(text.props.children[1],1);await h.close();
 });
 for(const [name,error,redirect] of [['세션 없음',{name:'AuthSessionMissingError'},true],['인증 만료',{status:401},true],['일시적 통신 실패',{name:'AuthRetryableFetchError'},false]])await test('홈 인증: '+name,async()=>{
  mocks['@/lib/auth']={client:{auth:{getUser:async()=>({data:{user:null},error})}}};
  mocks['@/lib/family']={};mocks['@/lib/questions']={};mocks['@/lib/home-data']={};mocks['@/lib/notifications']={};
  const h=await mount(load('src/app/home.tsx').default);assert.deepEqual(calls,redirect?['/']:[]);if(!redirect)assert.ok(JSON.stringify(h.tree.toJSON()).includes('다시 시도'));await h.close();
 });
 await test('애칭·대표 칭호 수정 중 화면 복귀 시 편집값 보존',async()=>{
  mocks['@/lib/family']={getMyFamily:async()=>({nickname_for_partner:'기존 애칭'})};
  let h=await mount(load('src/app/my/nickname.tsx').default);await act(async()=>h.tree.root.findByType('TextInput').props.onChangeText('새 애칭'));await h.focus(false);await h.focus(true);assert.equal(h.tree.root.findByType('TextInput').props.value,'새 애칭');await h.close();
  reset();mocks['@/lib/exam']={getMyTitles:async()=>[{title:'첫 칭호'},{title:'새 칭호'}],getSelectedTitle:async()=>'첫 칭호'};
  h=await mount(load('src/app/my/titles.tsx').default);await act(async()=>h.tree.root.findAllByType('Pressable').filter(x=>x.props.accessibilityRole==='radio')[1].props.onPress());await h.focus(false);await h.focus(true);assert.equal(h.tree.root.findAllByType('Pressable').filter(x=>x.props.accessibilityRole==='radio')[1].props.accessibilityState.checked,true);await h.close();
 });
 for (const role of ['parent','child']) await test(role+' 역할 설정은 한 개 스켈레톤 후 폼 표시 · 생성 중 입력 유지 · 재진입',async()=>{
  let userJob=deferred(), createJob=deferred();
  mocks['@/lib/auth']={client:{auth:{getUser:()=>userJob.promise},from:()=>({upsert:async()=>({error:null})})}};
  mocks['@/lib/family']={getMyFamily:async()=>null,createFamily:()=>createJob.promise,familyError:()=> '저장 오류'};
  const Screen=load('src/app/setup.tsx').default;
  let h=await mount(Screen);assert.equal(h.tree.root.findAllByType('OnboardingSkeleton').length,1);
  assert.equal(h.tree.root.findAllByType('NicknameField').length,0);
  await act(async()=>userJob.resolve({data:{user:{id:role}}}));
  assert.equal(h.tree.root.findAllByType('OnboardingSkeleton').length,0);
  await act(async()=>h.tree.root.findByType('NicknameField').props.onChangeText('우리 가족'));
  const submit=()=>h.tree.root.findAllByType('Pressable').find(n=>n.props.accessibilityRole==='button');
  await act(async()=>{void submit().props.onPress();});
  assert.equal(h.tree.root.findByType('NicknameField').props.value,'우리 가족');assert.equal(submit().props.disabled,true);
  assert.equal(h.tree.root.findAllByType('OnboardingSkeleton').length,0);
  await act(async()=>createJob.reject(Error('network')));assert.equal(submit().props.disabled,false);await h.close();
  userJob=deferred();h=await mount(Screen);assert.equal(h.tree.root.findAllByType('OnboardingSkeleton').length,1);
  await h.close();await act(async()=>userJob.resolve({data:{user:{id:role}}}));assert.deepEqual(calls,[]);
 });
 await test('로그인 콜백은 역할 스켈레톤 하나 · 종료 후 늦은 화면 이동 없음',async()=>{
  let job=deferred();mocks['@/lib/auth']={completeWebLogin:()=>job.promise};mocks['@/lib/family']={getMyFamily:async()=>null,readPendingCode:async()=>null};
  const Screen=load('src/app/auth/callback.tsx').default;let h=await mount(Screen);
  assert.equal(h.tree.root.findAllByType('OnboardingSkeleton').length,1);await act(async()=>job.resolve());assert.deepEqual(calls,['/setup']);await h.close();
  calls=[];job=deferred();h=await mount(Screen);await h.close();await act(async()=>job.resolve());assert.deepEqual(calls,[]);
 });
 await test('초대 코드 확인은 입력 유지 · 오류 후 재시도 가능',async()=>{
  const job=deferred();mocks['@/components/InviteUi']={InvitePage:({children,bottom})=>React.createElement('View',null,children,bottom),ActionButton:'ActionButton',inviteStyles:{}};
  mocks['@/lib/family']={normalizeCode:v=>v,savePendingCode:async()=>{},previewInvite:()=>job.promise};
  const h=await mount(load('src/app/invite/code.tsx').default);await act(async()=>h.tree.root.findByType('TextInput').props.onChangeText('123456789ABC'));
  await act(async()=>{h.tree.root.findByType('ActionButton').props.onPress();});
  assert.equal(h.tree.root.findByType('TextInput').props.value,'123456789ABC');assert.equal(h.tree.root.findByType('ActionButton').props.disabled,true);
  await act(async()=>job.reject(Error('network')));assert.equal(h.tree.root.findByType('ActionButton').props.disabled,false);assert.equal(h.tree.root.findByType('TextInput').props.value,'123456789ABC');await h.close();
 });
 console.log(`${passed} UX 회귀 테스트 통과`);
})().catch(e=>{console.error(e);process.exitCode=1;});
