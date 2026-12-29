// Extended interaction checks for the staged EXECUTING web overview.
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

if (process.env.TEST_AUTHENTICATED !== '1') {
  console.log('SKIP authenticated interaction suite: set TEST_AUTHENTICATED=1 with a real Supabase session profile.');
  process.exit(0);
}

const executablePath = process.env.CHROME_PATH;
if (!executablePath) throw new Error('Set CHROME_PATH to a local Chromium/Chrome executable.');
const url = process.env.TEST_URL || 'http://127.0.0.1:4182/executing/';
const downloadDir = '/tmp/executing-demo-downloads';
rmSync(downloadDir, { recursive: true, force: true }); mkdirSync(downloadDir, { recursive: true });
const browser = await puppeteer.launch({ executablePath, headless: true, ...(process.env.TEST_AUTH_PROFILE ? { userDataDir: process.env.TEST_AUTH_PROFILE } : {}), args: ['--no-sandbox', '--disable-setuid-sandbox'] });
const page = await browser.newPage(); page.setDefaultTimeout(12000);
const errors = []; let failures = 0;
page.on('pageerror', (error) => errors.push(error.message)); page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
const check = (ok, label, detail) => { console.log(ok ? 'PASS' : 'FAIL', label, detail === undefined ? '' : JSON.stringify(detail)); if (!ok) failures += 1; };
const settle = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));
const go = async (id) => { await page.evaluate((id) => { location.hash = `#/${id}`; }, id); await page.waitForSelector(`[data-route="${id}"]`); await settle(100); };
const clickText = async (text, selector = 'button') => { const found = await page.evaluate(({ text, selector }) => { const element = [...document.querySelectorAll(selector)].find((item) => item.textContent?.includes(text)); if (!element) return false; element.click(); return true; }, { text, selector }); if (!found) throw new Error(`Missing ${selector}: ${text}`); await settle(); };
const bodyText = () => page.evaluate(() => document.body.innerText);
try {
  await page.setViewport({ width: 1440, height: 1000 });
  await page.goto(url, { waitUntil: 'networkidle0' }); await page.waitForSelector('.dashboard-module');
  // Dashboard quick capture opens the actual form.
  await clickText('Add task'); await page.waitForSelector('.modal-backdrop');
  check(await page.evaluate(() => Boolean(document.querySelector('input[placeholder="What needs to happen?"]'))), 'dashboard quick capture opens task form');
  await page.type('input[placeholder="What needs to happen?"]', 'Dashboard quick task'); await page.click('.modal button[type="submit"]'); await page.waitForFunction(() => !document.querySelector('.modal-backdrop'));
  check((await bodyText()).includes('Dashboard quick task'), 'dashboard quick task is saved');
  // Sidebar collapse and restore.
  await page.click('button[aria-label="Collapse sidebar"]');
  await page.waitForFunction(() => document.querySelector('.sidebar')?.classList.contains('is-collapsed'));
  check(await page.evaluate(() => document.querySelector('.sidebar')?.classList.contains('is-collapsed')), 'desktop sidebar collapses');
  await page.click('button[aria-label="Expand sidebar"]');
  await page.waitForFunction(() => !document.querySelector('.sidebar')?.classList.contains('is-collapsed'));
  check(await page.evaluate(() => !document.querySelector('.sidebar')?.classList.contains('is-collapsed')), 'desktop sidebar expands');
  // Task deletion.
  await go('tasks');
  const deleted = await page.evaluate(() => { const item = [...document.querySelectorAll('.task-item')].find((element) => element.textContent?.includes('Read 20 pages')); if (!item) return false; item.querySelector('.delete-button').click(); return true; }); await settle();
  check(deleted && !(await bodyText()).includes('Read 20 pages'), 'task deletion works');
  // Habit creation.
  await go('habits'); await clickText('New habit'); await page.type('input[placeholder="e.g. Read for ten minutes"]', 'Extended habit'); await page.click('.modal button[type="submit"]'); await page.waitForFunction(() => !document.querySelector('.modal-backdrop'));
  check((await bodyText()).includes('Extended habit'), 'habit creation works');
  // Goal creation.
  await go('goals'); await clickText('New goal'); await page.type('input[placeholder="What do you want to move forward?"]', 'Extended goal'); await page.type('input[placeholder="e.g. 4 sessions / week"]', 'Three sessions'); await page.type('input[placeholder="First draft, review, publish"]', 'Start,Finish'); await page.click('.modal button[type="submit"]'); await page.waitForFunction(() => !document.querySelector('.modal-backdrop'));
  check((await bodyText()).includes('Extended goal'), 'goal creation works');
  // Calendar scheduling.
  await go('calendar'); await clickText('Schedule task'); await page.type('input[placeholder="What needs to happen?"]', 'Calendar scheduled task'); await page.click('.modal button[type="submit"]'); await page.waitForFunction(() => !document.querySelector('.modal-backdrop'));
  check((await bodyText()).includes('Calendar scheduled task'), 'calendar scheduling works');
  // Routine reset after progression.
  await go('routines'); await clickText('Start routine'); await clickText('Complete & next'); await clickText('Reset routine');
  check(await page.evaluate(() => !document.querySelector('.routine-steps .is-done')), 'routine reset works');
  // Tracker slider and custom tracker.
  await go('trackers'); await page.focus('.tracker-card input[type="range"]'); await page.keyboard.press('End'); await settle();
  check((await page.$eval('.tracker-card .tracker-value', (element) => element.textContent)).includes('8'), 'tracker range updates value');
  await clickText('Custom tracker'); await page.type('input[placeholder="e.g. Minutes outside"]', 'Minutes outside'); await page.type('input[placeholder="e.g. minutes"]', 'minutes'); await page.click('.modal button[type="submit"]'); await page.waitForFunction(() => !document.querySelector('.modal-backdrop'));
  check((await bodyText()).includes('Minutes outside'), 'custom tracker creation works');
  // Score weight keyboard interaction.
  await go('score'); await page.focus('.weight-row input'); await page.keyboard.press('End'); await settle();
  check((await page.$eval('.weight-row output', (element) => element.textContent)) === '100', 'score weight control updates');
  // Reduced motion preference.
  await go('themes'); await page.click('button[aria-label="Reduced motion"]');
  check(await page.evaluate(() => document.documentElement.dataset.reducedMotion === 'true'), 'reduced motion preference applies');
  await page.click('button[aria-label="Reduced motion"]');
  // Backup export, valid import, invalid import and reset confirmation.
  const cdp = await page.createCDPSession(); await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir });
  await go('backup'); await clickText('Export workspace data');
  let exportFile = '';
  for (let i = 0; i < 20; i += 1) { const files = readdirSync(downloadDir).filter((file) => file.endsWith('.json')); if (files.length) { exportFile = `${downloadDir}/${files[0]}`; break; } await settle(100); }
  check(Boolean(exportFile && existsSync(exportFile)), 'JSON backup export downloads', exportFile);
  if (exportFile) {
    const backup = JSON.parse(readFileSync(exportFile, 'utf8')); backup.tasks.push({ id: 'imported-task', title: 'Imported backup task', date: backup.selectedDate, completed: false, priority: 'medium', subtasks: [] });
    const importFile = '/tmp/executing-valid-import.json'; writeFileSync(importFile, JSON.stringify(backup));
    const input = await page.$('input[type="file"]'); await input.uploadFile(importFile); await settle(400);
    await go('tasks'); check((await bodyText()).includes('Imported backup task'), 'valid JSON backup restores');
    await go('backup'); const invalidFile = '/tmp/executing-invalid-import.json'; writeFileSync(invalidFile, '{bad json'); const invalidInput = await page.$('input[type="file"]'); await invalidInput.uploadFile(invalidFile); await settle(250);
    check((await page.$eval('.form-message', (element) => element.textContent)).includes('valid JSON'), 'invalid backup is rejected safely');
    await clickText('Reset workspace'); await page.waitForSelector('.modal-backdrop'); await clickText('Reset workspace', '.modal button'); await settle(400); await go('tasks');
    check(!(await bodyText()).includes('Imported backup task'), 'reset restores original sample data');
  }
  // Legal pages remain available outside the SPA.
  for (const path of ['privacy', 'terms']) { await page.goto(`http://127.0.0.1:4182/executing/${path}/`, { waitUntil: 'networkidle0' }); check(await page.evaluate(() => Boolean(document.querySelector('article'))), `${path} legal page remains available`); }
  // Mobile overflow audit across every route. Return from the standalone legal pages to the SPA first.
  await page.goto(url, { waitUntil: 'networkidle0' }); await page.waitForSelector('.dashboard-module');
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  for (const route of ['overview', 'today', 'tasks', 'habits', 'calendar', 'routines', 'goals', 'journal', 'trackers', 'focus', 'insights', 'score', 'ranks', 'streaks', 'achievements', 'widgets', 'themes', 'backup', 'privacy', 'roadmap', 'product']) {
    await go(route); const dimensions = await page.evaluate(() => ({ width: document.body.scrollWidth, viewport: innerWidth })); check(dimensions.width <= dimensions.viewport + 1, `mobile overflow ${route}`, dimensions);
  }
  check(errors.length === 0, 'no extended browser errors', errors);
} catch (error) { failures += 1; console.error('EXTENDED_SUITE_ERROR', error); } finally { await browser.close(); }
console.log(failures ? `EXTENDED_FAILURES ${failures}` : 'EXTENDED_INTERACTIONS_OK'); process.exitCode = failures ? 1 : 0;
