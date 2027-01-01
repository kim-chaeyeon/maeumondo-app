// Isolated CSS fixture plus actual exported app. No external requests or accounts.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const root = process.env.QA_WEB_ROOT || path.resolve('dist');
const output = process.env.QA_OUTPUT_DIR || '/tmp/maeumondo-input-focus';
const source = fs.readFileSync('src/app/_layout.tsx', 'utf8');
const css = source.match(/style\.textContent\s*=\s*`([\s\S]*?)`/)[1];
fs.mkdirSync(output, { recursive: true });
const results = [];
(async () => {
  const server = http.createServer((req, res) => {
    let file = path.resolve(root, '.' + req.url.split('?')[0]);
    if (!file.startsWith(path.resolve(root) + path.sep) && file !== path.resolve(root)) {
      res.writeHead(403); res.end(); return;
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
    res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.html') ? 'text/html' : 'application/octet-stream');
    res.end(fs.readFileSync(file));
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    const types = ['text', 'email', 'password', 'tel', 'number', 'search', 'url'];
    await page.setContent(`<style>${css}</style><textarea id="multi"></textarea>${types.map(type => `<input id="${type}" type="${type}">`).join('')}<div id="edit" contenteditable="true"></div><button id="button">Button</button><a id="link" href="#">Link</a><input id="checkbox" type="checkbox"><input id="disabled" disabled>`);
    for (const id of ['multi', ...types, 'edit']) {
      const element = page.locator('#' + id);
      await element.click();
      await page.keyboard.type(id === 'number' ? '12' : 'test');
      assert.equal(await element.evaluate(e => getComputedStyle(e).outlineStyle), 'none');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
      assert.equal(await element.evaluate(e => document.activeElement === e), true);
      assert.equal(await element.evaluate(e => getComputedStyle(e).outlineStyle), 'none');
      results.push({ case: 'fixture text ' + id, clickAndKeyboardOutline: 'none' });
    }
    for (const id of ['button', 'link', 'checkbox']) {
      const element = page.locator('#' + id);
      await element.focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
      const outline = await element.evaluate(e => getComputedStyle(e).outline);
      assert.ok(outline.startsWith('3px solid'));
      results.push({ case: 'fixture control ' + id, outline });
    }
    assert.equal(await page.locator('#disabled').isDisabled(), true);
    assert.equal(await page.locator('#disabled').isEditable(), false);
    results.push({ case: 'fixture disabled', disabled: true, editable: false });
    await page.goto(origin);
    await page.getByRole('button', { name: /코드 입력하기/ }).waitFor();
    await page.keyboard.press('Tab');
    const buttonOutline = await page.evaluate(() => getComputedStyle(document.activeElement).outline);
    assert.ok(buttonOutline.startsWith('3px solid'));
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    const input = page.getByRole('textbox', { name: '초대 코드', exact: true });
    await input.waitFor();
    await input.click();
    await input.fill('ABC');
    assert.equal(await input.evaluate(e => getComputedStyle(e).outlineStyle), 'none');
    assert.equal(await input.inputValue(), 'ABC');
    assert.equal(await page.getByRole('button', { name: '초대장 확인하기', exact: true }).isDisabled(), true);
    results.push({ case: 'actual invite', inputOutline: 'none', typing: true, emptyShortSubmitDisabled: true, buttonOutline });
    await context.close();
  } catch (error) {
    results.push({ failure: error.message });
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2));
  }
  console.log(JSON.stringify(results));
})().catch(error => { console.error(error.message); process.exitCode = 1; });
