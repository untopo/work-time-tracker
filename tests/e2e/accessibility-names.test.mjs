// Controls that have no visible text must have an accessible name. Run with: npm run test:e2e
import { test, before, after } from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { startServer, launchBrowser, newPage, seedStorage, makeSeed } from './helpers.mjs';

let server;
let baseUrl;
let browser;
const VERSION = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;

before(async () => {
  ({ server, url: baseUrl } = await startServer());
  browser = await launchBrowser();
});
after(async () => {
  await browser?.close();
  server?.close();
});

test('date fields, rate delete buttons, goal bar and page title have accessible names', async () => {
  const { context, page, problems } = await newPage(browser, baseUrl);
  try {
    await seedStorage(page, baseUrl, { ...makeSeed(30), [`releaseSpotlightSeen:${VERSION}`]: '1' });
    const attr = (selector, name) => page.locator(selector).first().getAttribute(name);
    assert.equal(await page.locator('h1').count(), 1, 'one page heading');
    assert.ok(await attr('#stats-date-picker', 'aria-label'));
    assert.ok(await attr('#call-log-date-picker', 'aria-label'));
    assert.equal(await attr('.delete-rate-btn', 'aria-label'), 'Delete rate');
    assert.equal(await attr('#goal-progress-bar', 'aria-label'), 'Daily goal progress');
    assert.equal(await attr('#goal-progress-bar', 'aria-valuemax'), '100');
    assert.ok(Number.isFinite(Number(await attr('#goal-progress-bar', 'aria-valuenow'))));
    assert.equal(await attr('#floating-dock-drag-handle', 'aria-label'), null, 'no aria-label on a plain div');
    assert.equal(await attr('#floating-call-dock', 'role'), 'region');
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});
