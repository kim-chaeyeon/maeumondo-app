// Render the real LoadingView; only native APIs and assets are mocked.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const React = require('react');
const { create, act } = require('react-test-renderer');
global.IS_REACT_ACT_ENVIRONMENT = true;
let resolvePreference, rejectPreference, listener, removed;
function load() {
  removed = false;
  const preference = new Promise((resolve, reject) => {
    resolvePreference = resolve;
    rejectPreference = reject;
  });
  const native = {
    Image: 'Image', View: 'View', StyleSheet: { create: value => value },
    Platform: { OS: 'web' }, Easing: { out: x => x, cubic: x => x },
    Animated: { View: 'AnimatedView', Value: class { stopAnimation() {} setValue() {} interpolate() { return 0; } }, timing: () => ({ start() {}, stop() {} }) },
    AccessibilityInfo: {
      isReduceMotionEnabled: () => preference,
      addEventListener: (_, callback) => {
        listener = callback;
        return { remove() { removed = true; } };
      },
    },
  };
  function compile(file) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function('require', 'module', 'exports', code)(name => {
    if (name === 'react-native') return native;
    if (name === 'expo-router') return { usePathname: () => '/' };
    if (name === '@/components/MotionProvider') return provider;
    if (name === '@/components/FontSize') return { AppText: 'Text' };
    if (name === '@/theme/colors') return { colors: {} };
    if (/\.(png|gif)$/.test(name)) return name;
    return require(name);
  }, module, module.exports);
  return module.exports;
  }
  const provider = compile('src/components/MotionProvider.tsx');
  const { LoadingView } = compile('src/components/LoadingView.tsx');
  return () => React.createElement(provider.MotionProvider, null, React.createElement(LoadingView));
}
async function scenario(name, run) {
  const Component = load();
  let tree;
  await act(async () => { tree = create(React.createElement(Component)); });
  const still = () => tree.root.findByType('Image').props.source.endsWith('.png');
  try { await run({ tree, still }); }
  finally { await act(async () => tree.unmount()); }
  assert.equal(removed, true);
  console.log('PASS ' + name);
}
(async () => {
  await scenario('initial query stays still; normal preference animates; live toggle stays still', async ({ tree, still }) => {
    assert.equal(still(), true);
    assert.ok(tree.root.findAllByType('Text').some(node => node.props.children === '로딩 중'));
    await act(async () => resolvePreference(false));
    assert.equal(still(), false);
    await act(async () => listener(true));
    assert.equal(still(), true);
  });
  await scenario('newer live preference wins over late initial response', async ({ still }) => {
    await act(async () => listener(true));
    await act(async () => resolvePreference(false));
    assert.equal(still(), true);
  });
  await scenario('failed preference lookup remains static', async ({ still }) => {
    await act(async () => rejectPreference(Error('unavailable')));
    assert.equal(still(), true);
  });
  console.log('3 loading motion scenarios passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
