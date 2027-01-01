const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const React = require('react');
const {create, act} = require('react-test-renderer');
global.IS_REACT_ACT_ENVIRONMENT = true;
let reduced = false, motions = [], listener;
const native = {Pressable:'Pressable',Platform:{OS:'web'},StyleSheet:{flatten:s=>Array.isArray(s)?Object.assign({},...s.filter(Boolean)):s},AccessibilityInfo:{isReduceMotionEnabled:async()=>reduced,addEventListener:(_,fn)=>{listener=fn;return {remove(){}};}}};
const animation = {__esModule:true,default:{createAnimatedComponent:c=>c},useReducedMotion:()=>reduced,useSharedValue:v=>React.useRef({get(){return v;},set(x){v=x;if(x?.sequence || x?.callback)motions.push(x);}}).current,useAnimatedStyle:f=>f(),Easing:{bezier:()=>null},withTiming:(value,config,callback)=>({value,config,callback}),withSequence:(...sequence)=>({sequence}),cancelAnimation:()=>{}};
const mod={exports:{}};
new Function('require','module','exports',ts.transpileModule(fs.readFileSync('src/components/BouncePressable.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText)(n=>n==='react-native'?native:n==='react-native-reanimated'?animation:n==='react-native-worklets'?{scheduleOnRN:f=>f()}:require(n),mod,mod.exports);
const Button=mod.exports.Pressable;
const event={persist(){}};
let count=0;
async function scenario(name,run){motions=[];reduced=false;await run();count++;console.log('PASS '+name);}
async function mount(props){let tree;await act(async()=>{tree=create(React.createElement(Button,props,'보기'));});return tree;}
function complete(){const motion=motions.at(-1);(motion.sequence?motion.sequence.at(-1):motion).callback(true);}
(async()=>{
await scenario('반동 완료 전 이동 없음 · 연속 탭 한 번만 실행',async()=>{let calls=0;const t=await mount({onPress:()=>calls++});const p=t.root.findByType('Pressable').props;await act(async()=>{p.onPressIn(event);p.onPressOut(event);p.onPress(event);p.onPress(event);});assert.equal(calls,0);assert.equal(motions.length,1);await act(async()=>complete());assert.equal(calls,1);await act(async()=>t.unmount());});
await scenario('드래그 취소는 동작하지 않음',async()=>{let calls=0;const t=await mount({onPress:()=>calls++});const p=t.root.findByType('Pressable').props;await act(async()=>{p.onPressIn(event);p.onPressOut(event);});assert.equal(calls,0);assert.equal(motions.length,0);await act(async()=>t.unmount());});
await scenario('애니메이션 중 화면 제거는 늦은 이동 취소',async()=>{let calls=0;const t=await mount({onPress:()=>calls++});await act(async()=>t.root.findByType('Pressable').props.onPress(event));await act(async()=>t.unmount());complete();assert.equal(calls,0);});
await scenario('비활성화된 버튼과 도중 비활성화는 실행 안 함',async()=>{let calls=0;const onPress=()=>calls++;const t=await mount({onPress,disabled:true});await act(async()=>t.root.findByType('Pressable').props.onPress(event));assert.equal(motions.length,0);await act(async()=>t.update(React.createElement(Button,{onPress})));await act(async()=>t.root.findByType('Pressable').props.onPress(event));await act(async()=>t.update(React.createElement(Button,{onPress,disabled:true})));complete();assert.equal(calls,0);await act(async()=>t.unmount());});
await scenario('동작 줄이기 설정은 기다림 없이 실행',async()=>{reduced=true;let calls=0;const t=await mount({onPress:()=>calls++});await act(async()=>t.root.findByType('Pressable').props.onPress(event));assert.equal(calls,1);assert.equal(motions.length,0);await act(async()=>t.unmount());});
await scenario('사진·공유 동작은 사용자 클릭 안에서 즉시 한 번만 실행',async()=>{let calls=0;const t=await mount({onPress:()=>calls++,immediate:true});const p=t.root.findByType('Pressable').props;await act(async()=>{p.onPress(event);p.onPress(event);});assert.equal(calls,1);complete();assert.equal(calls,1);await act(async()=>t.unmount());});
for (const mode of ['pointer','keyboard']) await scenario('subtle '+mode+' 즉시 실행·연타 잠금·완료 후 재입력',async()=>{let calls=0;const t=await mount({feedbackVariant:'subtle',onPress:()=>calls++});const p=t.root.findByType('Pressable').props;await act(async()=>{if(mode==='pointer'){p.onPressIn(event);p.onPressOut(event);}p.onPress(event);p.onPress(event);});assert.equal(calls,1);await act(async()=>complete());assert.equal(calls,1);await act(async()=>p.onPress(event));assert.equal(calls,2);await act(async()=>t.unmount());});
await scenario('subtle 취소·비활성은 실행하지 않음',async()=>{let calls=0;const t=await mount({feedbackVariant:'subtle',onPress:()=>calls++});const p=t.root.findByType('Pressable').props;await act(async()=>{p.onPressIn(event);p.onPressOut(event);});assert.equal(calls,0);await act(async()=>t.update(React.createElement(Button,{feedbackVariant:'subtle',disabled:true,onPress:()=>calls++})));await act(async()=>t.root.findByType('Pressable').props.onPress(event));assert.equal(calls,0);await act(async()=>t.unmount());});
await scenario('subtle unmount 후 추가 동작 없음',async()=>{let calls=0;const t=await mount({feedbackVariant:'subtle',onPress:()=>calls++});await act(async()=>t.root.findByType('Pressable').props.onPress(event));assert.equal(calls,1);await act(async()=>t.unmount());complete();assert.equal(calls,1);});
await scenario('subtle 모션 축소는 애니메이션 없이 실행',async()=>{reduced=true;let calls=0;const t=await mount({feedbackVariant:'subtle',onPress:()=>calls++});await act(async()=>t.root.findByType('Pressable').props.onPress(event));assert.equal(calls,1);assert.equal(motions.length,0);await act(async()=>t.unmount());});
console.log(`${count} button feedback scenarios passed`);
})().catch(e=>{console.error(e);process.exit(1);});
