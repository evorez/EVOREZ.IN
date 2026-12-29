// Signed-out authentication gate and real Supabase OAuth wiring smoke test.
// This deliberately does not create a mock session or complete a Google login.
import puppeteer from 'puppeteer-core';
import { fileURLToPath } from 'node:url';

const executablePath = process.env.CHROME_PATH;
if (!executablePath) throw new Error('Set CHROME_PATH to a local Chromium/Chrome executable.');
const url = process.env.TEST_URL || 'http://127.0.0.1:4182/executing/';
const expectedRedirect = url.split('#')[0];
const axePath = fileURLToPath(new URL('../node_modules/axe-core/axe.min.js', import.meta.url));
const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
const page = await browser.newPage();
page.setDefaultTimeout(15000);
const errors = [];
let failures = 0;
let oauthUrl = '';
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
const check = (ok, label, detail) => { console.log(ok ? 'PASS' : 'FAIL', label, detail === undefined ? '' : JSON.stringify(detail)); if (!ok) failures += 1; };

try {
  await page.evaluateOnNewDocument(() => {
    window.__executingIdbOpens = [];
    const originalOpen = indexedDB.open.bind(indexedDB);
    indexedDB.open = (...args) => { window.__executingIdbOpens.push(args[0]); return originalOpen(...args); };
  });
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    if (request.url().includes('/auth/v1/authorize')) {
      oauthUrl = request.url();
      request.abort().catch(() => {});
    } else {
      request.continue().catch(() => {});
    }
  });

  await page.setViewport({ width: 1440, height: 1000 });
  await page.goto(`${url.split('#')[0]}#/tasks`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.auth-gate');
  check(await page.evaluate(() => Boolean(document.querySelector('.auth-gate')) && !document.querySelector('.dashboard-module') && !document.querySelector('.sidebar') && !document.querySelector('[data-route="tasks"]')), 'signed-out hash route cannot open the workspace');
  const text = await page.evaluate(() => document.body.innerText);
  check(text.includes('Sign in to open EXECUTING') && text.includes('Continue with Google'), 'Google sign-in method is visible');
  check(text.includes('signed-out local demo is disabled'), 'signed-out local fallback is explicitly disabled');
  check(!text.toLowerCase().includes('magic link') && !await page.$('input[type="email"]'), 'no email/password or magic-link login method is presented');
  check(await page.evaluate(() => window.__executingIdbOpens.length === 0), 'signed-out workspace does not open IndexedDB', await page.evaluate(() => window.__executingIdbOpens));
  await page.addScriptTag({ path: axePath });
  const axeResult = await page.evaluate(async () => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } }));
  check(axeResult.violations.length === 0, 'signed-out login gate passes automated WCAG audit', axeResult.violations.map((item) => ({ id: item.id, impact: item.impact, nodes: item.nodes.length })));

  for (const path of ['privacy', 'terms']) {
    await page.goto(`${new URL(url).origin}/executing/${path}/`, { waitUntil: 'networkidle0' });
    check(await page.evaluate(() => Boolean(document.querySelector('article'))), `${path} legal page remains public`);
  }

  await page.goto(`${expectedRedirect}#/overview`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.auth-gate');
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  check(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1), 'mobile login gate has no horizontal overflow', await page.evaluate(() => ({ width: document.body.scrollWidth, viewport: innerWidth })));
  const googleDisabled = await page.$eval('.auth-google-button', (element) => element.disabled);
  if (googleDisabled) {
    check(await page.evaluate(() => document.body.innerText.includes('not configured')), 'unconfigured deployment explains and disables Google sign-in');
    console.log('SKIP OAuth request capture: public Supabase browser configuration is not present');
  } else {
    await page.click('.auth-google-button');
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const parsed = oauthUrl ? new URL(oauthUrl) : null;
    check(Boolean(parsed && parsed.pathname === '/auth/v1/authorize' && parsed.searchParams.get('provider') === 'google'), 'Google button requests the real Supabase OAuth endpoint', oauthUrl);
    check(Boolean(parsed && parsed.searchParams.get('redirect_to') === expectedRedirect), 'OAuth redirect uses the current app origin', parsed?.searchParams.get('redirect_to'));
  }
  check(errors.length === 0, 'no browser errors', errors);
} catch (error) {
  failures += 1;
  console.error('AUTH_GATE_SUITE_ERROR', error);
} finally {
  await browser.close();
}
console.log(failures ? `AUTH_GATE_FAILURES ${failures}` : 'AUTH_GATE_OK');
process.exitCode = failures ? 1 : 0;
