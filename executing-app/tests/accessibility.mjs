// WCAG 2.1 A/AA audit for every overview route in dark and light themes.
// Start the staged site first, then run with CHROME_PATH and TEST_URL.
import puppeteer from 'puppeteer-core';
import { fileURLToPath } from 'node:url';

if (process.env.TEST_AUTHENTICATED !== '1') {
  console.log('SKIP authenticated accessibility suite: set TEST_AUTHENTICATED=1 with a real Supabase session profile.');
  process.exit(0);
}

const executablePath = process.env.CHROME_PATH;
if (!executablePath) throw new Error('Set CHROME_PATH to a local Chromium/Chrome executable.');
const url = process.env.TEST_URL || 'http://127.0.0.1:4182/executing/';
const axePath = fileURLToPath(new URL('../node_modules/axe-core/axe.min.js', import.meta.url));
const routes = ['overview', 'today', 'tasks', 'habits', 'calendar', 'routines', 'goals', 'journal', 'trackers', 'focus', 'insights', 'score', 'ranks', 'streaks', 'achievements', 'widgets', 'themes', 'backup', 'privacy', 'roadmap', 'product'];
const accents = [['Crimson', 'crimson'], ['Maroon', 'maroon'], ['Sapphire', 'sapphire'], ['Emerald', 'emerald'], ['Golden', 'golden']];
const browser = await puppeteer.launch({ executablePath, headless: true, ...(process.env.TEST_AUTH_PROFILE ? { userDataDir: process.env.TEST_AUTH_PROFILE } : {}), args: ['--no-sandbox', '--disable-setuid-sandbox'] });
const context = await browser.createBrowserContext();
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
let failures = 0;
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
const settle = (ms = 700) => new Promise((resolve) => setTimeout(resolve, ms));
const check = (ok, label, detail) => { console.log(ok ? 'PASS' : 'FAIL', label, detail === undefined ? '' : JSON.stringify(detail)); if (!ok) failures += 1; };
const go = async (id) => { await page.evaluate((id) => { location.hash = `#/${id}`; }, id); await page.waitForSelector(`[data-route="${id}"]`); await settle(); };
const audit = async (label) => {
  if (await page.evaluate(() => typeof axe === 'undefined')) await page.addScriptTag({ path: axePath });
  const result = await page.evaluate(async () => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } }));
  const violations = result.violations.map((item) => ({ id: item.id, impact: item.impact, nodes: item.nodes.length, targets: item.nodes.slice(0, 5).map((node) => node.target) }));
  check(violations.length === 0, label, violations);
};
const chooseTheme = async (label) => {
  await go('themes');
  const clicked = await page.evaluate((label) => { const button = [...document.querySelectorAll('button')].find((item) => item.textContent?.includes(label)); if (!button) return false; button.click(); return true; }, label);
  if (!clicked) throw new Error(`Missing theme: ${label}`);
  await settle(300);
};

try {
  await page.setViewport({ width: 1440, height: 1000 });
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.dashboard-module');
  await page.addScriptTag({ path: axePath });
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await chooseTheme('Porcelain');
    else await chooseTheme('Obsidian');
    for (const route of routes) await audit(`${theme} · ${route}`);
  }
  // Exercise every accent on the dashboard and product showcase in both themes.
  for (const theme of ['dark', 'light']) {
    await chooseTheme(theme === 'dark' ? 'Obsidian' : 'Porcelain');
    for (const [label, id] of accents) {
      await go('themes');
      await page.click(`button[aria-label="${label} accent"]`);
      await page.waitForFunction((id) => document.documentElement.dataset.accent === id, {}, id);
      await settle(300);
      for (const route of ['overview', 'product']) await audit(`${theme} · ${id} accent · ${route}`);
    }
  }
  // Mobile layouts use the same semantic colors plus the floating navigation.
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  for (const theme of ['dark', 'light']) {
    await chooseTheme(theme === 'dark' ? 'Obsidian' : 'Porcelain');
    for (const route of routes) await audit(`mobile ${theme} · ${route}`);
  }
  check(errors.length === 0, 'no accessibility-run browser errors', errors);
} catch (error) {
  failures += 1;
  console.error('ACCESSIBILITY_SUITE_ERROR', error);
} finally {
  await browser.close();
}
console.log(failures ? `ACCESSIBILITY_FAILURES ${failures}` : 'ACCESSIBILITY_ACCEPTANCE_OK');
process.exitCode = failures ? 1 : 0;
