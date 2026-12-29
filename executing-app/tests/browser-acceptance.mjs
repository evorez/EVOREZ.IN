// Reproducible browser smoke suite. Start the staged site first, then run:
// CHROME_PATH=/path/to/chrome TEST_URL=http://127.0.0.1:4182/executing/ npm run test:browser
import puppeteer from 'puppeteer-core';

if (process.env.TEST_AUTHENTICATED !== '1') {
  console.log('SKIP authenticated workspace suite: set TEST_AUTHENTICATED=1 with a real Supabase session profile.');
  process.exit(0);
}

const executablePath = process.env.CHROME_PATH;
if (!executablePath) throw new Error('Set CHROME_PATH to a local Chromium/Chrome executable.');
const url = process.env.TEST_URL || 'http://127.0.0.1:4182/executing/';
const browser = await puppeteer.launch({ executablePath, headless: true, ...(process.env.TEST_AUTH_PROFILE ? { userDataDir: process.env.TEST_AUTH_PROFILE } : {}), args: ['--no-sandbox', '--disable-setuid-sandbox'] });
const page = await browser.newPage();
page.setDefaultTimeout(12000);
const errors = [];
let failures = 0;
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
const check = (ok, label) => { console.log(ok ? 'PASS' : 'FAIL', label); if (!ok) failures += 1; };
const go = async (id) => { await page.evaluate((id) => { location.hash = `#/${id}`; }, id); await page.waitForSelector(`[data-route="${id}"]`); };
const clickText = async (text) => { const found = await page.evaluate((text) => { const element = [...document.querySelectorAll('button')].find((item) => item.textContent?.includes(text)); if (!element) return false; element.click(); return true; }, text); if (!found) throw new Error(`Missing button: ${text}`); };

try {
  await page.setViewport({ width: 1440, height: 1000 });
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.dashboard-module');
  check((await page.title()).includes('EXECUTING'), 'branded overview');
  await go('tasks');
  await clickText('New task');
  await page.type('input[placeholder="What needs to happen?"]', 'Browser test task');
  await page.click('.modal button[type="submit"]');
  await page.waitForFunction(() => !document.querySelector('.modal-backdrop'));
  check((await page.evaluate(() => document.body.innerText)).includes('Browser test task'), 'task creation');
  await go('habits');
  await page.click('.habit-card .full-width-button');
  check((await page.$eval('.habit-card .full-width-button', (element) => element.textContent)).includes('Undo today'), 'habit check-in');
  await go('journal');
  await clickText('New entry');
  await page.type('.note-title-input', 'Persistent note');
  await page.type('.note-body-input', 'Saved in cloud workspace.');
  await new Promise((resolve) => setTimeout(resolve, 900));
  check((await page.$eval('.save-status', (element) => element.textContent)).includes('Saved in workspace'), 'journal autosave');
  await go('focus');
  await clickText('10 min');
  await clickText('Start focus');
  const before = await page.$eval('.timer-ring .ring-copy strong', (element) => element.textContent);
  await new Promise((resolve) => setTimeout(resolve, 1200));
  const after = await page.$eval('.timer-ring .ring-copy strong', (element) => element.textContent);
  check(before !== after, 'focus countdown');
  await clickText('Pause');
  await go('themes');
  await clickText('Porcelain');
  check(await page.evaluate(() => document.documentElement.dataset.theme === 'light'), 'light theme');
  await go('widgets');
  await page.click('.widget-card .toggle');
  await go('overview');
  check(await page.evaluate(() => !document.querySelector('.progress-metric')), 'widget visibility');
  await go('product');
  check(await page.evaluate(() => [...document.querySelectorAll('a')].every((element) => new URL(element.href, location.href).origin === location.origin)), 'no external redirect links');
  check(!(await page.evaluate(() => document.body.innerText)).includes('Get on Google Play'), 'no unverified app-store call to action');
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await go('overview');
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.mobile-bottom-nav')).display === 'flex' && document.body.scrollWidth <= innerWidth), 'mobile layout');
  const routes = ['overview', 'today', 'tasks', 'habits', 'calendar', 'routines', 'goals', 'journal', 'trackers', 'focus', 'insights', 'score', 'ranks', 'streaks', 'achievements', 'widgets', 'themes', 'backup', 'privacy', 'roadmap', 'product'];
  for (const route of routes) { await go(route); check(await page.evaluate(() => Boolean(document.querySelector('.module h1'))), `route ${route}`); }
  check(errors.length === 0, `no browser errors ${JSON.stringify(errors)}`);
} catch (error) {
  failures += 1;
  console.error(error);
} finally {
  await browser.close();
}
console.log(failures ? `BROWSER_FAILURES ${failures}` : 'BROWSER_ACCEPTANCE_OK');
process.exitCode = failures ? 1 : 0;
