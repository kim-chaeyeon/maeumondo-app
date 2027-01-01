// Actual MotionProvider and BottomNav with synthetic router/native animation surfaces.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const React = require('react');
const { create, act } = require('react-test-renderer');
global.IS_REACT_ACT_ENVIRONMENT = true;
let pathname = '/home', listener, resolvePreference;
const motions = [], navigation = [];
class Value {
  constructor(value) { this.value = value; }
  setValue(value) { this.value = value; }
  stopAnimation() {}
  interpolate() { return this.value; }
}
const native = {
  View: 'View', Platform: { OS: 'web' }, StyleSheet: { create: x => x }, ScrollView:'ScrollView', AppState:{currentState:'active',addEventListener:()=>({remove(){}})},
  Easing: { cubic: x => x, out: x => x, bezier: () => x => x },
  Animated: { loop: x=>x, Value, View: 'AnimatedView', timing: (_, config) => ({ start() { motions.push(config); }, stop() {} }) },
  AccessibilityInfo: {
    isReduceMotionEnabled: () => new Promise(resolve => { resolvePreference = resolve; }),
    addEventListener: (_, fn) => { listener = fn; return { remove() {} }; },
  },
};
let motionModule;
function load(file) {
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function('require', 'module', 'exports', code)(name => {
    if (name === 'react-native') return native;
    if (name === 'expo-router') return { usePathname: () => pathname, router: {
      push: value => navigation.push(['push', value]), replace: value => navigation.push(['replace', value]),
    } };
    if (name === '@/components/BottomNav') return { BottomNav:'BottomNav' };
    if (name === './OnboardingShape') return { OnboardingShape:'Shape' };
    if (name === '@/components/MotionProvider') return motionModule;
    if (name === '@/components/BouncePressable') return { Pressable: 'Pressable' };
    if (name === '@/components/FontSize') return { AppText: 'Text' };
    if (name === '@/components/NavIcon') return { NavIcon: 'Icon' };
    if (name === 'react-native-safe-area-context') return { useSafeAreaInsets: () => ({ bottom: 0 }) };
    return require(name);
  }, mod, mod.exports);
  return mod.exports;
}
const {ContentSkeleton}=load('src/components/ContentSkeleton.tsx');
(async()=>{let tree;await act(async()=>{tree=create(React.createElement(ContentSkeleton,{variant:'photo',immediate:true}));});await act(async()=>listener(true));assert.equal(tree.root.findAllByType('AnimatedView').length,0);await act(async()=>resolvePreference(false));const shimmer=tree.root.findAllByType('AnimatedView').length;await act(async()=>tree.unmount());assert.equal(shimmer,0,'late initial false must not override newer reduced=true');console.log('PASS skeleton late preference');})().catch(e=>{console.error(e.message);process.exitCode=1;});
