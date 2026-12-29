// Offline PWA shell test with the browser HTTP cache disabled. The workspace
// itself requires an online cloud load; the signed-out login shell stays cached.
// Start the staged site first, then run with CHROME_PATH and TEST_URL.
import puppeteer from 'puppeteer-core';

const executablePath = process.env.CHROME_PATH;
if (!executablePath) throw new Error('Set CHROME_PATH to a local Chromium/Chrome executable.');
const url = process.env.TEST_URL || 'http://127.0.0.1:4182/executing/';
const origin = new URL(url).origin;
const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
// Use a fresh default browser context: Chrome reports `in-incognito` as an
// installability error, while a normal fresh profile can be installed.
const page = await browser.newPage();
page.setDefaultTimeout(15000);
const errors = [];
let failures = 0;
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
const check = (ok, label, detail) => { console.log(ok ? 'PASS' : 'FAIL', label, detail === undefined ? '' : JSON.stringify(detail)); if (!ok) failures += 1; };

try {
  await page.setCacheEnabled(false);
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.auth-gate');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(async () => {
    const keys = await caches.keys();
    const key = keys.find((item) => item.startsWith('executing-web-'));
    if (!key) return false;
    const cache = await caches.open(key);
    const urls = (await cache.keys()).map((request) => request.url);
    return urls.some((item) => item.includes('/executing/assets/index-')) && urls.some((item) => item.includes('/executing/assets/') && item.endsWith('.css'));
  }, { timeout: 20000 });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const cached = await page.evaluate(async () => {
    const keys = await caches.keys();
    const cache = await caches.open(keys.find((item) => item.startsWith('executing-web-')));
    return (await cache.keys()).map((request) => request.url);
  });
  const required = await page.evaluate(() => [...document.querySelectorAll('script[src], link[rel="stylesheet"]')].map((element) => element.src || element.href));
  check(required.every((item) => cached.includes(item)), 'built JS and CSS are precached', { required, cached });
  check(cached.some((item) => item.endsWith('/executing/manifest.webmanifest')) && ['icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'].every((icon) => cached.some((item) => item.endsWith(`/executing/icons/${icon}`))), 'manifest and icons are precached');
  const cdp = await page.createCDPSession();
  await cdp.send('Page.enable');
  const appManifest = await cdp.send('Page.getAppManifest');
  check((appManifest.errors || []).length === 0, 'web app manifest parses without errors', appManifest.errors || []);
  const installability = await cdp.send('Page.getInstallabilityErrors');
  check((installability.installabilityErrors || []).length === 0, 'Chrome reports no PWA installability errors', installability.installabilityErrors || []);

  await page.setOfflineMode(true);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForSelector('.auth-gate');
  check((await page.title()).includes('EXECUTING'), 'offline login shell reload');
  check((await page.evaluate(() => document.body.innerText)).includes('Sign in to open EXECUTING'), 'offline signed-out gate remains available');
  await page.evaluate(() => { location.hash = '#/tasks'; });
  await page.waitForFunction(() => location.hash === '#/tasks' && !document.querySelector('[data-route="tasks"]'));
  check(await page.evaluate(() => Boolean(document.querySelector('.auth-gate'))), 'offline hash route remains behind authentication');
  await page.goto(`${origin}/executing/privacy/`, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForSelector('article');
  check((await page.evaluate(() => document.body.innerText)).length > 100, 'offline cached legal page');
  check(errors.length === 0, 'no offline browser errors', errors);
} catch (error) {
  failures += 1;
  console.error('PWA_SUITE_ERROR', error);
} finally {
  await browser.close();
}
console.log(failures ? `PWA_FAILURES ${failures}` : 'PWA_ACCEPTANCE_OK');
process.exitCode = failures ? 1 : 0;
