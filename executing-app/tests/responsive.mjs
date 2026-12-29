// Responsive layout and navigation checks at phone, tablet and desktop sizes.
import puppeteer from 'puppeteer-core';

if (process.env.TEST_AUTHENTICATED !== '1') {
  console.log('SKIP authenticated responsive suite: set TEST_AUTHENTICATED=1 with a real Supabase session profile.');
  process.exit(0);
}

const executablePath = process.env.CHROME_PATH;
if (!executablePath) throw new Error('Set CHROME_PATH to a local Chromium/Chrome executable.');
const url = process.env.TEST_URL || 'http://127.0.0.1:4182/executing/';
const routes = ['overview', 'today', 'tasks', 'habits', 'calendar', 'routines', 'goals', 'journal', 'trackers', 'focus', 'insights', 'score', 'ranks', 'streaks', 'achievements', 'widgets', 'themes', 'backup', 'privacy', 'roadmap', 'product'];
const browser = await puppeteer.launch({ executablePath, headless: true, ...(process.env.TEST_AUTH_PROFILE ? { userDataDir: process.env.TEST_AUTH_PROFILE } : {}), args: ['--no-sandbox', '--disable-setuid-sandbox'] });
const context = await browser.createBrowserContext();
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
let failures = 0;
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
const settle = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));
const check = (ok, label, detail) => { console.log(ok ? 'PASS' : 'FAIL', label, detail === undefined ? '' : JSON.stringify(detail)); if (!ok) failures += 1; };
const go = async (id) => { await page.evaluate((id) => { location.hash = `#/${id}`; }, id); await page.waitForSelector(`[data-route="${id}"]`); await settle(); };

try {
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.dashboard-module');
  for (const viewport of [{ width: 390, height: 844, name: 'phone' }, { width: 768, height: 1024, name: 'tablet-portrait' }, { width: 1024, height: 768, name: 'tablet-landscape' }, { width: 1440, height: 1000, name: 'desktop' }]) {
    await page.setViewport({ width: viewport.width, height: viewport.height, isMobile: viewport.name === 'phone', hasTouch: viewport.name === 'phone' });
    for (const route of routes) {
      await go(route);
      const dimensions = await page.evaluate(() => ({ width: document.body.scrollWidth, viewport: innerWidth, height: innerHeight }));
      check(dimensions.width <= dimensions.viewport + 1, `${viewport.name} overflow · ${route}`, dimensions);
    }
  }

  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await go('overview');
  const navAtTop = await page.evaluate(() => { const rect = document.querySelector('.mobile-bottom-nav').getBoundingClientRect(); return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: innerWidth, height: innerHeight, position: getComputedStyle(document.querySelector('.mobile-bottom-nav')).position }; });
  check(navAtTop.position === 'fixed' && navAtTop.top >= 0 && navAtTop.bottom <= navAtTop.height && navAtTop.left >= 0 && navAtTop.right <= navAtTop.width, 'mobile bottom nav stays inside viewport', navAtTop);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await settle(400);
  const navAtBottom = await page.evaluate(() => { const nav = document.querySelector('.mobile-bottom-nav').getBoundingClientRect(); const footer = document.querySelector('.app-footer').getBoundingClientRect(); return { navTop: nav.top, navBottom: nav.bottom, footerBottom: footer.bottom, viewportHeight: innerHeight }; });
  check(navAtBottom.navBottom <= navAtBottom.viewportHeight && navAtBottom.footerBottom <= navAtBottom.navTop, 'mobile footer clears bottom nav at page end', navAtBottom);
  await page.click('button[aria-label="Open navigation"]');
  await page.waitForSelector('.mobile-drawer');
  await page.evaluate(() => { const link = [...document.querySelectorAll('.mobile-drawer a')].find((item) => item.textContent?.includes('Focus timer')); if (!link) throw new Error('Missing Focus timer drawer link'); link.click(); });
  await page.waitForSelector('[data-route="focus"]');
  await page.waitForFunction(() => !document.querySelector('.mobile-drawer'));
  check(true, 'mobile drawer navigates and closes');

  await page.setViewport({ width: 1440, height: 1000 });
  await go('overview');
  await page.keyboard.down('Control'); await page.keyboard.press('k'); await page.keyboard.up('Control');
  await page.waitForSelector('.modal-backdrop input[aria-label="Search modules"]');
  await page.type('.modal-backdrop input[aria-label="Search modules"]', 'focus');
  await page.keyboard.press('Enter');
  await page.waitForSelector('[data-route="focus"]');
  check(true, 'command palette keyboard navigation');
  await page.setViewport({ width: 1024, height: 768 });
  await go('overview');
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.sidebar')).display !== 'none' && getComputedStyle(document.querySelector('.mobile-bottom-nav')).display === 'none'), 'tablet landscape uses desktop sidebar');
  await page.click('.profile-avatar');
  await page.waitForSelector('[data-route="themes"]');
  check(true, 'theme preferences open preferences');
  check(errors.length === 0, 'no responsive browser errors', errors);
} catch (error) {
  failures += 1;
  console.error('RESPONSIVE_SUITE_ERROR', error);
} finally {
  await browser.close();
}
console.log(failures ? `RESPONSIVE_FAILURES ${failures}` : 'RESPONSIVE_ACCEPTANCE_OK');
process.exitCode = failures ? 1 : 0;
