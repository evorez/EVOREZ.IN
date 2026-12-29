// Capture final overview screenshots from the staged production site.
// Usage: CHROME_PATH=/path/to/chrome TEST_URL=http://127.0.0.1:4182/executing/ npm run screenshots
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const executablePath = process.env.CHROME_PATH;
if (!executablePath) throw new Error('Set CHROME_PATH to a local Chromium/Chrome executable.');
const url = process.env.TEST_URL || 'http://127.0.0.1:4182/executing/';
const output = fileURLToPath(new URL('../screenshots/', import.meta.url));
mkdirSync(output, { recursive: true });
const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
const context = await browser.createBrowserContext();
const page = await context.newPage();
const settle = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));
const go = async (id) => { await page.evaluate((id) => { location.hash = `#/${id}`; }, id); await page.waitForSelector(`[data-route="${id}"]`); await settle(); };
const capture = async (name, fullPage = false) => { await page.screenshot({ path: `${output}${name}.png`, fullPage }); console.log(`saved screenshots/${name}.png`); };

try {
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.dashboard-module');
  await settle();
  await capture('desktop-dashboard', true);
  await go('product');
  await capture('desktop-product', true);

  await go('themes');
  await page.evaluate(() => { [...document.querySelectorAll('button')].find((item) => item.textContent?.includes('Porcelain'))?.click(); });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  await go('overview');
  await settle(3400);
  await capture('desktop-light', true);

  await go('themes');
  await page.evaluate(() => { [...document.querySelectorAll('button')].find((item) => item.textContent?.includes('Obsidian'))?.click(); });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  await settle(3400);
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await go('overview');
  await capture('mobile-dashboard');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await settle(400);
  await capture('mobile-dashboard-bottom');
  await go('product');
  await capture('mobile-product');

  await page.setViewport({ width: 768, height: 1024, deviceScaleFactor: 1 });
  await go('overview');
  await capture('tablet-dashboard');
} finally {
  await browser.close();
}
