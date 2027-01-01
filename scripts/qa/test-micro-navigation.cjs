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
  View: 'View', Platform: { OS: 'web' }, StyleSheet: { create: x => x },
  Easing: { cubic: x => x, out: x => x, bezier: () => x => x },
  Animated: { Value, View: 'AnimatedView', timing: (_, config) => ({ start() { motions.push(config); }, stop() {} }) },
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
    if (name === '@/components/MotionProvider') return motionModule;
    if (name === '@/components/BouncePressable') return { Pressable: 'Pressable' };
    if (name === '@/components/FontSize') return { AppText: 'Text' };
    if (name === '@/components/NavIcon') return { NavIcon: 'Icon' };
    if (name === 'react-native-safe-area-context') return { useSafeAreaInsets: () => ({ bottom: 0 }) };
    return require(name);
  }, mod, mod.exports);
  return mod.exports;
}
motionModule = load('src/components/MotionProvider.tsx');
const { BottomNav } = load('src/components/BottomNav.tsx');
let mounts = 0;
function Child() { React.useEffect(() => { mounts++; }, []); return React.createElement('Child'); }
let active = 'home';
function App() { return React.createElement(motionModule.MotionProvider, null,
  React.createElement(Child), React.createElement(BottomNav, { active })); }
(async () => {
  let tree;
  await act(async () => { tree = create(React.createElement(App)); });
  assert.equal(motions.length, 0);
  await act(async () => resolvePreference(false));
  assert.equal(motions.length, 0);
  const refresh = async route => { pathname = route; await act(async () => tree.update(React.createElement(App))); };
  await act(async () => tree.root.findAllByType('View')[0].props.onLayout({ nativeEvent: { layout: { width: 390 } } }));
  const buttons = () => tree.root.findAllByType('Pressable');
  await act(async () => buttons()[0].props.onPress());
  assert.equal(navigation.length, 0);
  await act(async () => buttons()[2].props.onPress());
  assert.deepEqual(navigation.pop(), ['push', '/exam-ticket-preview']);
  await refresh('/exam-ticket-preview');
  await refresh('/home');
  assert.equal(motions.length, 0);
  active = 'photo';
  await refresh('/memories');
  assert.ok(motions.some(x => x.duration === 200));
  assert.ok(motions.some(x => x.duration > 0 && x.duration <= 180));
  assert.equal(buttons()[1].props.accessibilityState.selected, true);
  assert.equal(mounts, 1);
  const count = motions.length;
  await refresh('/memories');
  assert.equal(motions.length, count);
  await act(async () => listener(true));
  active = 'user';
  await refresh('/my');
  assert.equal(motions.length, count);
  assert.equal(mounts, 1);
  await act(async () => tree.unmount());
  console.log('PASS initial static, modal roundtrip, selected tab, 180/200ms config, no child remount, same path, reduced motion');
})().catch(error => { console.error(error); process.exitCode = 1; });
