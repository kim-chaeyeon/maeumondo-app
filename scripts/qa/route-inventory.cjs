// Read-only route inventory, not a release pass/fail suite.
// pageErrors and overflow are observations; only inspection failures set exit 1.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

(async () => {
  const appRoot = process.env.QA_APP_ROOT || process.cwd();
  const root = process.env.QA_WEB_ROOT;
  const out = process.env.QA_OUTPUT_DIR;
  if (!root || !out) throw Error('QA_WEB_ROOT and QA_OUTPUT_DIR required');
  fs.mkdirSync(out, { recursive: true });

  // Derive route paths from existing files without changing app source.
  const routes = [];
  function scan(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        scan(file);
      } else if (entry.name.endsWith('.tsx')) {
        routes.push('/' + path.relative(path.join(appRoot, 'src/app'), file)
          .replace(/\\/g, '/')
          .replace(/\.tsx$/, '')
          .replace(/(^|\/)index$/, ''));
      }
    }
  }
  scan(path.join(appRoot, 'src/app'));

  // Serve only the supplied export on loopback, with SPA route fallback.
  const server = http.createServer((req, res) => {
    let file = path.resolve(root, '.' + req.url.split('?')[0]);
    if (!file.startsWith(path.resolve(root) + path.sep) && file !== path.resolve(root)) {
      res.writeHead(403);
      res.end();
      return;
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(root, 'index.html');
    }
    const contentType = file.endsWith('.js') ? 'text/javascript'
      : file.endsWith('.html') ? 'text/html'
      : file.endsWith('.png') ? 'image/png'
      : 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.end(fs.readFileSync(file));
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  const results = [];

  try {
    browser = await chromium.launch();
    for (const route of routes) {
      if (route === '/_layout' || route.startsWith('/dev/') || route === '/auth/callback') {
        results.push({
          route,
          status: 'excluded',
          reason: 'layout, development-only or external-auth callback',
        });
        continue;
      }

      // Each observation has fresh storage; no real account or external request.
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        serviceWorkers: 'block',
      });
      let blocked = 0;
      await context.route('**/*', requestRoute => {
        if (new URL(requestRoute.request().url()).origin === origin) {
          return requestRoute.continue();
        }
        blocked++;
        return requestRoute.abort();
      });
      const page = await context.newPage();
      let pageErrors = 0;
      page.on('pageerror', () => pageErrors++);

      try {
        await page.goto(origin + route);
        // Fixed observation window; later async failures are not ruled out.
        await page.waitForTimeout(1000);
        results.push({
          route,
          landed: new URL(page.url()).pathname,
          blocked,
          pageErrors,
          ...await page.evaluate(() => ({
            hasVisibleText: document.body.innerText.trim().length > 0,
            overflow: document.documentElement.scrollWidth > innerWidth,
            buttons: document.querySelectorAll('button,[role=button]').length,
            inputs: document.querySelectorAll('input,textarea').length,
          })),
        });
      } catch {
        results.push({ route, status: 'inspection-failed' });
      } finally {
        await context.close();
      }
    }
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
    fs.writeFileSync(path.join(out, 'route-inventory.json'), JSON.stringify({
      method: 'unauthenticated isolated Chromium; all external requests aborted; 1000ms observation, not full feature or real iPhone validation',
      results,
    }, null, 2));
  }

  if (results.some(result => result.status === 'inspection-failed')) {
    process.exitCode = 1;
  }
  console.log('Route observations saved:', results.length);
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
