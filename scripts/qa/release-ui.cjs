// Local-only production timing. No accounts, external requests, traces or screenshots.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const current = process.env.QA_WEB_ROOT;
const baseline = process.env.QA_BASELINE_ROOT;
const output = process.env.QA_OUTPUT_DIR;
if (!current || !output) throw Error('QA_WEB_ROOT and QA_OUTPUT_DIR are required');
for (const directory of [current, baseline].filter(Boolean)) {
  if (!fs.existsSync(path.join(directory, 'index.html'))) throw Error('Missing export index.html');
}
fs.mkdirSync(output, { recursive: true });

async function main() {
  let root, browser;
  const results = [];
  const builds = baseline ? ['baseline', 'current'] : ['current'];
  const expectedSamples = builds.length * 3;
  let failure = null;
  const server = http.createServer((req, res) => {
    try {
      let file = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
      if (file !== path.resolve(root) && !file.startsWith(path.resolve(root) + path.sep)) {
        res.writeHead(403); res.end(); return;
      }
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
      const mime = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png' };
      res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
      res.end(fs.readFileSync(file));
    } catch {
      res.writeHead(400); res.end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    browser = await chromium.launch();
    for (let i = 0; i < 3; i++) {
      for (const build of builds) {
        root = build === 'baseline' ? baseline : current;
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
        try {
          await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
          const page = await context.newPage();
          await page.goto(origin);
          const button = page.getByRole('button', { name: /코드 입력하기/ });
          await button.waitFor();
          await page.evaluate(() => {
            window.transitionSample = null;
            document.addEventListener('click', event => {
              if (!event.target.closest('[role="button"]')?.textContent.includes('코드 입력하기')) return;
              const start = performance.now();
              const frames = [];
              let last = start;
              function step(time) {
                frames.push(time - last);
                last = time;
                const input = document.querySelector('input[aria-label="초대 코드"]');
                if (location.pathname === '/invite/code' && input && input.getBoundingClientRect().height > 0) {
                  window.transitionSample = { elapsed: performance.now() - start, frames };
                  return;
                }
                if (time - start > 5000) {
                  window.transitionSample = { error: 'timeout', frames };
                  return;
                }
                requestAnimationFrame(step);
              }
              requestAnimationFrame(step);
            }, true);
          });
          await button.click();
          await page.waitForFunction(() => window.transitionSample !== null);
          const sample = await page.evaluate(() => window.transitionSample);
          results.push({ build, i, ...sample });
          if (sample.error || !Number.isFinite(sample.elapsed) || sample.elapsed < 0) {
            throw Error('Invalid or timed-out transition sample');
          }
        } finally {
          await context.close();
        }
      }
    }
    if (results.length !== expectedSamples) throw Error('Incomplete sample count');
  } catch (error) {
    failure = error;
  } finally {
    try {
      if (browser) await browser.close();
    } finally {
      await new Promise(resolve => server.close(resolve));
      fs.writeFileSync(path.join(output, 'transition-results.json'), JSON.stringify({
        method: 'click capture performance.now to rAF-observed route and input; HTTP cache disabled; exclude first frame interval; desktop Chromium is not iPhone Chrome',
        expectedSamples,
        complete: !failure && results.length === expectedSamples,
        failure: failure ? 'Measurement failed; consult local stderr' : null,
        samples: results,
      }, null, 2));
    }
  }
  if (failure) throw failure;
  console.log('Saved complete sanitized transition-results.json');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
